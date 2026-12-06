import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { deleteCurrentUser, getCurrentUser, logoutUser, restoreAccountSession, subscribeToAccountSync, synchronizeCurrentAccount, updateUser } from './lib/auth'
import { getGuest, saveGuest } from './lib/guest'
import { getSlotKey, getWeekKey } from './lib/date'
import { clampExtraMealCount, type FlexibleMealType } from './lib/mealSlots'
import { isIOSDevice } from './lib/platform'
import { getRecipeHash, parseRecipeHash } from './lib/recipeLinks'
import { addRecentlyViewedByCountry } from './lib/recipeHistory'
import { setRecipeNote } from './lib/recipeNotes'
import { ensureSocialSession, fetchSocialPosts, fetchSocialStories, mergeFirstPostsPage, publishSocialPost, publishSocialStory, removeSocialPost, removeSocialStory, resetSocialSessionCache, type PublishSocialStoryInput, type SocialPost } from './lib/socialApi'
import { getActiveSocialStories, pruneExpiredSocialStories, replaceCachedSocialStories, subscribeToSocialStories, type SocialStory } from './lib/socialStories'
import { recipes } from './data/recipes'
import { removeFlexibleMealOccurrence } from './lib/countryStorage'
import { pendingSyncCount } from './lib/accountApi'
import type { CountrySelection } from './lib/catalogCountry'
import { mealLabels, type MealType, type PublicUser, type Recipe, type UserPreferences, type WeeklyPlan } from './types'
import { AppNav, type AppView } from './components/AppNav'
import { AuthWelcome } from './components/AuthWelcome'
import { SocialStoryComposer, type SocialComposerKind } from './components/SocialStoryComposer'
import { useSocialInteractions } from './lib/useSocialInteractions'
import { AutoPlanModal, makePlannedMeal, QuickPlanModal, RecipePickerModal } from './components/PlanModals'
import { HomeView } from './views/HomeView'
import { CatalogView } from './views/CatalogView'
import { PlannerView } from './views/PlannerView'
import { ShoppingListView } from './views/ShoppingListView'
import { ProfileView } from './views/ProfileView'
import { RecipeDetail } from './views/RecipeDetail'
import { SocialView } from './views/SocialView'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

const GUEST_ACTIVE_KEY = 'meshi.guest.active'

function getRecipeFromHash(hash: string): Recipe | null {
  const target = parseRecipeHash(hash)
  if (!target) return null
  return recipes.find((recipe) =>
    recipe.slug === target.slug && (!target.country || recipe.country === target.country),
  ) ?? null
}

function getRecipeFromLocation(state: unknown, hash: string): Recipe | null {
  const recipeId = (state as { meshiRecipeId?: string } | null)?.meshiRecipeId
  return (recipeId ? recipes.find((recipe) => recipe.id === recipeId) : null) ?? getRecipeFromHash(hash)
}

function scrollImmediately(top: number): void {
  const previousBehavior = document.documentElement.style.scrollBehavior
  document.documentElement.style.scrollBehavior = 'auto'
  window.scrollTo(0, top)
  document.documentElement.style.scrollBehavior = previousBehavior
}

export default function App() {
  const [user, setUser] = useState<PublicUser | null>(() => {
    const account = getCurrentUser()
    if (account) return account
    return localStorage.getItem(GUEST_ACTIVE_KEY) === '1' ? getGuest() : null
  })
  const [view, setView] = useState<AppView>('home')
  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(() => getRecipeFromHash(window.location.hash))
  const [weekDate, setWeekDate] = useState(new Date())
  const [pickerTarget, setPickerTarget] = useState<{ date: Date; meal: MealType; occurrence: number } | null>(null)
  const [quickPlanRecipe, setQuickPlanRecipe] = useState<Recipe | null>(null)
  const [autoPlanOpen, setAutoPlanOpen] = useState(false)
  const [autoPlanDate, setAutoPlanDate] = useState(new Date())
  const [socialStories, setSocialStories] = useState<SocialStory[]>(() => getActiveSocialStories())
  const [socialLoading, setSocialLoading] = useState(true)
  const [socialServerAvailable, setSocialServerAvailable] = useState(false)
  const [communityAuthorId, setCommunityAuthorId] = useState<string | null>(null)
  const [storyComposerOpen, setStoryComposerOpen] = useState(false)
  const [composerKind, setComposerKind] = useState<SocialComposerKind>('story')
  const [socialPosts, setSocialPosts] = useState<SocialPost[]>([])
  const [socialPostsHasMore, setSocialPostsHasMore] = useState(false)
  const socialPostsRef = useRef(socialPosts)
  socialPostsRef.current = socialPosts
  const socialPostsHasMoreRef = useRef(socialPostsHasMore)
  socialPostsHasMoreRef.current = socialPostsHasMore
  const loadingMorePosts = useRef(false)
  const [storyComposerRecipe, setStoryComposerRecipe] = useState<Recipe | null>(null)
  const [sharedStoryContext, setSharedStoryContext] = useState<SocialStory | null>(null)
  const [catalogCountry, setCatalogCountry] = useState<CountrySelection>('all')
  const [toast, setToast] = useState('')
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [online, setOnline] = useState(navigator.onLine)
  const [accountSyncState, setAccountSyncState] = useState<'syncing' | 'synced' | 'error'>('syncing')
  const selectedRecipeRef = useRef(selectedRecipe)
  const activeUserIdRef = useRef(user?.id)
  const userRef = useRef(user)
  const activeViewRef = useRef(view)
  const socialRequestSequence = useRef(0)
  const backgroundScrollPosition = useRef(0)
  const backgroundFocusTarget = useRef<HTMLElement | null>(null)
  const restoreBackgroundScroll = useRef(false)

  const selectRecipe = useCallback((recipe: Recipe | null) => {
    const previous = selectedRecipeRef.current
    if (!previous && recipe) {
      backgroundScrollPosition.current = window.scrollY
      backgroundFocusTarget.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    }
    if (previous && !recipe) restoreBackgroundScroll.current = true
    selectedRecipeRef.current = recipe
    setSelectedRecipe(recipe)
  }, [])

  useLayoutEffect(() => {
    if (selectedRecipe) {
      scrollImmediately(0)
      return
    }
    if (!restoreBackgroundScroll.current) return
    restoreBackgroundScroll.current = false
    scrollImmediately(backgroundScrollPosition.current)
    const focusTarget = backgroundFocusTarget.current
    backgroundFocusTarget.current = null
    if (focusTarget?.isConnected && !focusTarget.closest('[hidden]')) focusTarget.focus({ preventScroll: true })
  }, [selectedRecipe])

  useLayoutEffect(() => {
    scrollImmediately(0)
    const frame = requestAnimationFrame(() => scrollImmediately(0))
    return () => cancelAnimationFrame(frame)
  }, [view, user?.id])

  useEffect(() => {
    const previous = window.history.scrollRestoration
    window.history.scrollRestoration = 'manual'
    return () => {
      window.history.scrollRestoration = previous
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    const refreshAccount = async () => {
      if (!navigator.onLine) return
      setAccountSyncState('syncing')
      try {
        const restored = await restoreAccountSession()
        if (cancelled) return
        if (!restored) {
          // A connected legacy profile without a valid server cookie must go
          // through login so its password can explicitly authorize migration.
          // Its historical local record remains untouched until that succeeds.
          setUser((current) => current?.id === 'guest' ? current : null)
          return
        }
        setUser(restored)
        try {
          const synchronized = await synchronizeCurrentAccount()
          if (!cancelled && synchronized) {
            setUser(synchronized)
            setAccountSyncState('synced')
          }
        } catch {
          // The outbox remains local and will be retried on the next online event.
          if (!cancelled) setAccountSyncState('error')
        }
      } catch {
        // A transient server failure is not an authentication decision: keep
        // the locally cached screen and retry on the next online event.
        if (!cancelled) setAccountSyncState('error')
      }
    }
    const unsubscribe = subscribeToAccountSync((synchronized) => {
      if (!cancelled) {
        setUser((current) => current?.id === synchronized.id ? synchronized : current)
        setAccountSyncState('synced')
      }
    })
    const retryOnFocus = () => { if (navigator.onLine) void refreshAccount() }
    const retryTimer = window.setInterval(() => { if (navigator.onLine) void refreshAccount() }, 30_000)
    window.addEventListener('focus', retryOnFocus)
    void refreshAccount()
    return () => {
      cancelled = true
      unsubscribe()
      window.clearInterval(retryTimer)
      window.removeEventListener('focus', retryOnFocus)
    }
  }, [online])

  useEffect(() => {
    const beforeInstall = (event: Event) => {
      event.preventDefault()
      setInstallPrompt(event as BeforeInstallPromptEvent)
    }
    const goOnline = () => setOnline(true)
    const goOffline = () => setOnline(false)
    window.addEventListener('beforeinstallprompt', beforeInstall)
    window.addEventListener('online', goOnline)
    window.addEventListener('offline', goOffline)
    return () => {
      window.removeEventListener('beforeinstallprompt', beforeInstall)
      window.removeEventListener('online', goOnline)
      window.removeEventListener('offline', goOffline)
    }
  }, [])

  useEffect(() => {
    const handleHistory = (event: PopStateEvent) => {
      setSharedStoryContext(null)
      selectRecipe(getRecipeFromLocation(event.state, window.location.hash))
    }
    window.addEventListener('popstate', handleHistory)
    return () => window.removeEventListener('popstate', handleHistory)
  }, [selectRecipe])

  useEffect(() => {
    if (!toast) return undefined
    const timer = window.setTimeout(() => setToast(''), 2800)
    return () => window.clearTimeout(timer)
  }, [toast])

  // Chaque changement s'applique une seule fois à l'état enregistré (et non à
  // l'état affiché, qui peut être en retard d'une synchronisation) : sinon un
  // changement tout juste fait pouvait être annulé en silence par le suivant.
  const commitUser = useCallback((updater: (current: PublicUser) => PublicUser) => {
    const current = userRef.current
    if (!current) return
    const next = current.id === 'guest' ? saveGuest(updater(getGuest())) : updateUser(current.id, updater)
    userRef.current = next
    setUser(next)
  }, [])

  const showToast = useCallback((message: string) => setToast(message), [])
  const socialInteractions = useSocialInteractions(user, online && socialServerAvailable, showToast)
  const relatedRecipes = useMemo(() => selectedRecipe
    ? recipes.filter((recipe) => recipe.country === selectedRecipe.country)
    : [], [selectedRecipe?.country])
  const accountPendingSyncCount = user && user.id !== 'guest' ? pendingSyncCount(user.id) : 0
  const profileSyncStatus = user?.id === 'guest'
    ? 'local' as const
    : !online
      ? 'offline' as const
      : accountPendingSyncCount > 0 && accountSyncState !== 'error'
        ? 'pending' as const
        : accountSyncState
  activeViewRef.current = view
  userRef.current = user

  useEffect(() => {
    activeUserIdRef.current = user?.id
    socialRequestSequence.current += 1
    resetSocialSessionCache()
    setCommunityAuthorId(null)
    setSocialServerAvailable(false)
    setSocialLoading(Boolean(user))
  }, [user?.id])

  const refreshSocialStories = useCallback(async (silent = false) => {
    if (!user) return
    const requestUserId = user.id
    const requestSequence = socialRequestSequence.current + 1
    socialRequestSequence.current = requestSequence
    const isCurrentRequest = () => activeUserIdRef.current === requestUserId && socialRequestSequence.current === requestSequence
    if (!silent) setSocialLoading(true)
    if (!navigator.onLine) {
      if (!isCurrentRequest()) return
      pruneExpiredSocialStories()
      setSocialStories(getActiveSocialStories())
      setSocialServerAvailable(false)
      setSocialLoading(false)
      return
    }
    try {
      const [remoteStories, session, firstPosts] = await Promise.all([
        fetchSocialStories(),
        user.id === 'guest' ? Promise.resolve(null) : ensureSocialSession({ id: user.id, name: user.name }),
        fetchSocialPosts(),
      ])
      if (!isCurrentRequest()) return
      setCommunityAuthorId(session?.author.id ?? null)
      setSocialStories(replaceCachedSocialStories(remoteStories))
      const merged = mergeFirstPostsPage(socialPostsRef.current, firstPosts.posts, firstPosts.hasMore, socialPostsHasMoreRef.current)
      setSocialPosts(merged.posts)
      setSocialPostsHasMore(merged.hasMore)
      setSocialServerAvailable(true)
    } catch {
      if (!isCurrentRequest()) return
      pruneExpiredSocialStories()
      setSocialStories(getActiveSocialStories())
      setSocialServerAvailable(false)
    } finally {
      if (isCurrentRequest()) setSocialLoading(false)
    }
  }, [user?.id, user?.name])

  useEffect(() => {
    if (!user) return undefined
    void refreshSocialStories(false)
    const unsubscribe = subscribeToSocialStories(() => setSocialStories(getActiveSocialStories()))
    const timer = window.setInterval(() => {
      pruneExpiredSocialStories()
      setSocialStories(getActiveSocialStories())
      if (activeViewRef.current === 'social' && navigator.onLine && document.visibilityState === 'visible') void refreshSocialStories(true)
    }, 30_000)
    return () => {
      unsubscribe()
      window.clearInterval(timer)
    }
  }, [refreshSocialStories, user?.id, online])

  const savePreferences = useCallback((preferences: UserPreferences) => {
    commitUser((current) => ({ ...current, preferences }))
  }, [commitUser])

  const updateExtraMealCount = useCallback((meal: FlexibleMealType, count: number) => {
    if (!user) return
    const nextCount = clampExtraMealCount(count)
    const preferences = {
      ...user.preferences,
      ...(meal === 'snack' ? { snacksPerDay: nextCount } : { dessertsPerDay: nextCount }),
    }
    savePreferences(preferences)
    showToast(`${mealLabels[meal]} : ${nextCount} par jour`)
  }, [savePreferences, showToast, user])

  const removeExtraMealSlot = useCallback((meal: FlexibleMealType, occurrence: number) => {
    if (!user) return
    const currentCount = meal === 'snack' ? user.preferences.snacksPerDay : user.preferences.dessertsPerDay
    if (occurrence < 0 || occurrence >= currentCount) return
    const nextCount = clampExtraMealCount(currentCount - 1)

    commitUser((current) => {
      const latestPreferences = current.preferences
      const latestCount = meal === 'snack' ? latestPreferences.snacksPerDay : latestPreferences.dessertsPerDay
      if (occurrence < 0 || occurrence >= latestCount) return current
      const latestNextCount = clampExtraMealCount(latestCount - 1)
      const plans = removeFlexibleMealOccurrence(
        current.plans,
        meal,
        occurrence,
      )
      const preferences = {
        ...latestPreferences,
        ...(meal === 'snack' ? { snacksPerDay: latestNextCount } : { dessertsPerDay: latestNextCount }),
      }
      return {
        ...current,
        preferences,
        plans,
      }
    })

    showToast(`${mealLabels[meal]} supprimé · ${nextCount} par jour`)
  }, [commitUser, showToast, user])

  const toggleShoppingItem = useCallback((scopeKey: string, itemId: string, checked: boolean) => {
    commitUser((current) => {
      const currentItems = current.shoppingChecks?.[scopeKey] ?? []
      const nextItems = checked
        ? currentItems.includes(itemId) ? currentItems : [...currentItems, itemId]
        : currentItems.filter((id) => id !== itemId)
      const shoppingChecks = { ...(current.shoppingChecks ?? {}) }
      if (nextItems.length > 0) shoppingChecks[scopeKey] = nextItems
      else delete shoppingChecks[scopeKey]
      return { ...current, shoppingChecks }
    })
  }, [commitUser])

  const clearShoppingScope = useCallback((scopeKey: string) => {
    commitUser((current) => {
      if (!current.shoppingChecks?.[scopeKey]) return current
      const shoppingChecks = { ...current.shoppingChecks }
      delete shoppingChecks[scopeKey]
      return { ...current, shoppingChecks }
    })
  }, [commitUser])

  const changeView = useCallback((nextView: AppView) => {
    if (selectedRecipeRef.current) {
      window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`)
      selectRecipe(null)
    }
    setSharedStoryContext(null)
    setView(nextView)
  }, [selectRecipe])

  const openRecipe = (recipe: Recipe) => {
    setSharedStoryContext(null)
    window.history.pushState({ meshiRecipeId: recipe.id }, '', getRecipeHash(recipe))
    selectRecipe(recipe)
    commitUser((current) => ({
      ...current,
      recentlyViewed: addRecentlyViewedByCountry(current.recentlyViewed, recipe, recipes),
    }))
  }

  const openRecipeFromStory = (recipe: Recipe, story: SocialStory) => {
    setSharedStoryContext(story)
    window.history.pushState({ meshiRecipeId: recipe.id, miatlasSocialStoryId: story.id }, '', getRecipeHash(recipe))
    selectRecipe(recipe)
    commitUser((current) => ({
      ...current,
      recentlyViewed: addRecentlyViewedByCountry(current.recentlyViewed, recipe, recipes),
    }))
  }

  const closeRecipe = () => {
    setSharedStoryContext(null)
    if ((window.history.state as { meshiRecipeId?: string } | null)?.meshiRecipeId) window.history.back()
    else {
      if (getRecipeFromHash(window.location.hash)) {
        window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`)
      }
      selectRecipe(null)
    }
  }

  const openShoppingFromRecipe = () => {
    window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`)
    selectRecipe(null)
    changeView('shopping')
  }

  const toggleFavorite = (recipeId: string) => {
    const added = !(user?.favorites.includes(recipeId) ?? false)
    commitUser((current) => {
      return { ...current, favorites: added ? [...current.favorites, recipeId] : current.favorites.filter((id) => id !== recipeId) }
    })
    showToast(added ? 'Ajouté à vos favoris' : 'Retiré de vos favoris')
  }

  const saveRecipeNote = useCallback((recipeId: string, note: string | null) => {
    const hasNote = Boolean(note?.trim())
    commitUser((current) => ({
      ...current,
      recipeNotes: setRecipeNote(current.recipeNotes, recipeId, note),
    }))
    showToast(hasNote ? 'Note personnelle enregistrée' : 'Note personnelle supprimée')
  }, [commitUser, showToast])

  const openStoryComposer = useCallback((recipe: Recipe | null = null, kind: SocialComposerKind = 'story') => {
    if (user?.id === 'guest') {
      showToast('Connectez-vous pour publier sur le Social')
      return
    }
    if (!online || !socialServerAvailable) {
      showToast('Le serveur communautaire est indisponible pour le moment')
      return
    }
    setComposerKind(kind)
    setStoryComposerRecipe(recipe)
    setStoryComposerOpen(true)
  }, [online, showToast, socialServerAvailable, user?.id])

  const loadMoreSocialPosts = useCallback(async () => {
    const last = socialPosts.at(-1)
    if (!last || loadingMorePosts.current) return
    loadingMorePosts.current = true
    try {
      const page = await fetchSocialPosts(last.createdAt)
      setSocialPosts((current) => [...current, ...page.posts.filter((post) => !current.some((existing) => existing.id === post.id))])
      setSocialPostsHasMore(page.hasMore)
    } catch {
      setSocialPostsHasMore(false)
    } finally {
      loadingMorePosts.current = false
    }
  }, [socialPosts])

  const handleDeletePost = useCallback(async (post: SocialPost) => {
    if (!user) return
    try {
      await removeSocialPost({ id: user.id, name: user.name }, post.id)
      setSocialPosts((current) => current.filter((candidate) => candidate.id !== post.id))
      showToast('Publication supprimée')
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Impossible de supprimer cette publication')
    }
  }, [showToast, user?.id, user?.name])

  const closeStoryComposer = useCallback(() => {
    setStoryComposerOpen(false)
    setStoryComposerRecipe(null)
  }, [])

  const handlePublishStory = useCallback(async (input: PublishSocialStoryInput, kind: SocialComposerKind = 'story') => {
    if (!user) throw new Error('Connectez-vous avant de publier une story.')
    if (kind === 'post') {
      const { sharedNote: _note, shareNoteConsent: _consent, ...postInput } = input
      const post = await publishSocialPost({ id: user.id, name: user.name }, postInput)
      setCommunityAuthorId(post.authorId)
      setSocialPosts((current) => [post, ...current])
      closeStoryComposer()
      showToast('Publication en ligne')
      return
    }
    try {
      const story = await publishSocialStory({ id: user.id, name: user.name }, input)
      setCommunityAuthorId(story.authorId)
      setSocialStories((current) => replaceCachedSocialStories([story, ...current]))
      setSocialServerAvailable(true)
      closeStoryComposer()
      showToast('Story publiée pour 24 heures')
    } catch (error) {
      setSocialServerAvailable(false)
      throw error
    }
  }, [closeStoryComposer, showToast, user?.id, user?.name])

  const handleDeleteStory = useCallback(async (story: SocialStory) => {
    if (!user) return
    try {
      await removeSocialStory({ id: user.id, name: user.name }, story.id)
      setSocialStories((current) => replaceCachedSocialStories(current.filter((candidate) => candidate.id !== story.id)))
      showToast('Story supprimée')
    } catch (error) {
      setSocialServerAvailable(false)
      showToast(error instanceof Error ? error.message : 'Impossible de supprimer cette story')
    }
  }, [showToast, user?.id, user?.name])

  const savePlan = (plan: WeeklyPlan) => {
    const countries = new Set(Object.values(plan.slots).map((slot) => slot.country))
    const normalizedPlan: WeeklyPlan = {
      ...plan,
      country: countries.size > 1 ? 'MIXED' : countries.values().next().value ?? plan.country,
    }
    commitUser((current) => ({
      ...current,
      plans: { ...current.plans, [normalizedPlan.weekKey]: normalizedPlan },
    }))
  }

  const savePlans = (plans: WeeklyPlan[]) => {
    commitUser((current) => ({
      ...current,
      plans: plans.reduce((stored, plan) => {
        const countries = new Set(Object.values(plan.slots).map((slot) => slot.country))
        stored[plan.weekKey] = {
          ...plan,
          country: countries.size > 1 ? 'MIXED' : countries.values().next().value ?? plan.country,
        }
        return stored
      }, { ...current.plans }),
    }))
  }

  const addRecipeToDate = (date: Date, meal: MealType, recipe: Recipe, requestedOccurrence?: number) => {
    if (!user) return
    const weekKey = getWeekKey(date)
    const pickOccurrence = (profile: PublicUser) => {
      if ((meal !== 'snack' && meal !== 'dessert') || requestedOccurrence !== undefined) return requestedOccurrence ?? 0
      const existing = profile.plans[weekKey]
      const configuredCount = meal === 'snack' ? profile.preferences.snacksPerDay : profile.preferences.dessertsPerDay
      const availableCount = Math.max(1, clampExtraMealCount(configuredCount))
      return Array.from({ length: availableCount }, (_, index) => index)
        .find((index) => !existing?.slots[getSlotKey(date, meal, index)]) ?? 0
    }
    // Message calculé sur l'état affiché ; l'écriture, elle, relit l'état enregistré.
    const occurrence = pickOccurrence(user)
    commitUser((current) => {
      const existing = current.plans[weekKey] ?? { weekKey, country: recipe.country, slots: {} }
      const slotKey = getSlotKey(date, meal, pickOccurrence(current))
      const configuredCount = meal === 'snack' ? current.preferences.snacksPerDay : current.preferences.dessertsPerDay
      const preferences = (meal === 'snack' || meal === 'dessert') && requestedOccurrence === undefined && configuredCount < 1
        ? { ...current.preferences, ...(meal === 'snack' ? { snacksPerDay: 1 } : { dessertsPerDay: 1 }) }
        : current.preferences
      const slots = { ...existing.slots, [slotKey]: makePlannedMeal(recipe, preferences.householdSize) }
      const countries = new Set(Object.values(slots).map((slot) => slot.country))
      const plan: WeeklyPlan = {
        ...existing,
        slots,
        country: countries.size > 1 ? 'MIXED' : countries.values().next().value ?? existing.country,
      }
      return { ...current, preferences, plans: { ...current.plans, [weekKey]: plan } }
    })
    setQuickPlanRecipe(null)
    setPickerTarget(null)
    const suffix = (meal === 'snack' || meal === 'dessert') && occurrence > 0 ? ` ${occurrence + 1}` : ''
    showToast(`${recipe.title} ajouté · ${mealLabels[meal].toLowerCase()}${suffix}`)
  }

  const handleExit = () => {
    const exitingUser = user
    setUser(null)
    setCommunityAuthorId(null)
    setStoryComposerOpen(false)
    setSharedStoryContext(null)
    changeView('home')
    selectRecipe(null)
    if (exitingUser?.id === 'guest') {
      try { localStorage.removeItem(GUEST_ACTIVE_KEY) } catch { /* the UI already left discovery mode */ }
    } else {
      logoutUser()
    }
  }

  const handleDeleteAccount = async (password: string) => {
    if (!user || user.id === 'guest') return
    try {
      await deleteCurrentUser(user.id, password)
      setUser(null)
      setCommunityAuthorId(null)
      setStoryComposerOpen(false)
      setSharedStoryContext(null)
      changeView('home')
      selectRecipe(null)
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Suppression impossible. Réessayez.')
      throw error
    }
  }

  const handleInstall = async () => {
    if (!installPrompt) {
      showToast(isIOSDevice() ? 'Dans Safari : Partager, puis « Sur l’écran d’accueil »' : 'L’installation sera proposée par votre navigateur')
      return
    }
    await installPrompt.prompt()
    const choice = await installPrompt.userChoice
    if (choice.outcome === 'accepted') showToast('Cuisine Commune est installée')
    setInstallPrompt(null)
  }

  if (!user) {
    return <AuthWelcome onAuthenticated={(account) => { localStorage.removeItem(GUEST_ACTIVE_KEY); setUser(account) }} onGuest={() => { localStorage.setItem(GUEST_ACTIVE_KEY, '1'); setUser(getGuest()) }} />
  }

  return (
    <>
      <AppNav active={view} onChange={changeView} favoriteCount={user.favorites.length} />

      {selectedRecipe && (
        <>
          {!online && <div className="offline-banner">Mode hors ligne · vos recettes et plannings restent disponibles</div>}
          <RecipeDetail recipe={selectedRecipe} recipes={relatedRecipes} user={user} onBack={closeRecipe} onFavorite={toggleFavorite} onRecipeNote={saveRecipeNote} onPlan={setQuickPlanRecipe} onShopping={openShoppingFromRecipe} onOpenRecipe={openRecipe} onShareStory={(recipe) => openStoryComposer(recipe)} sharedStory={sharedStoryContext} onToast={showToast} />
        </>
      )}

      <div className="app-shell" hidden={Boolean(selectedRecipe)}>
        <a className="skip-link" href="#main-content">Aller au contenu</a>
        {!online && <div className="offline-banner">Mode hors ligne · vos recettes et plannings restent disponibles</div>}
        <main className="app-content" id="main-content">
          {view === 'home' && <HomeView user={user} recipes={recipes} onNavigate={changeView} onExploreCountry={(country) => { setCatalogCountry(country); changeView('recipes') }} onOpenRecipe={openRecipe} onFavorite={toggleFavorite} onAutoPlan={() => { setAutoPlanDate(new Date()); changeView('planner'); setAutoPlanOpen(true) }} />}
          {view === 'recipes' && <CatalogView recipes={recipes} user={user} initialCountry={catalogCountry} onCountryChange={setCatalogCountry} onOpenRecipe={openRecipe} onFavorite={toggleFavorite} />}
          {view === 'planner' && <PlannerView user={user} recipes={recipes} weekDate={weekDate} onWeekChange={setWeekDate} onSavePlan={savePlan} onPick={(date, meal, occurrence) => setPickerTarget({ date, meal, occurrence })} onExtraMealCount={updateExtraMealCount} onRemoveExtraMeal={removeExtraMealSlot} onOpenRecipe={openRecipe} onAutoPlan={(date = weekDate) => { setAutoPlanDate(date); setAutoPlanOpen(true) }} />}
          {view === 'social' && <SocialView user={user} recipes={recipes} stories={socialStories} posts={socialPosts} postsHasMore={socialPostsHasMore} currentAuthorId={communityAuthorId} loading={socialLoading} offline={!online || !socialServerAvailable} onCreate={(kind) => openStoryComposer(null, kind)} onDeleteStory={handleDeleteStory} onDeletePost={handleDeletePost} onLoadMorePosts={loadMoreSocialPosts} onOpenRecipe={(recipe, story) => (story ? openRecipeFromStory(recipe, story) : openRecipe(recipe))} onFavorite={toggleFavorite} onRepost={(recipe) => openStoryComposer(recipe, 'story')} interactions={socialInteractions} onToast={showToast} />}
          {view === 'shopping' && <ShoppingListView user={user} recipes={recipes} initialAnchor={weekDate} onToggleItem={toggleShoppingItem} onClearScope={clearShoppingScope} onOpenPlanner={(date) => { setWeekDate(date); changeView('planner') }} />}
          {view === 'favorites' && <CatalogView recipes={recipes} user={user} onOpenRecipe={openRecipe} onFavorite={toggleFavorite} favoritesOnly />}
          {view === 'profile' && <ProfileView user={user} syncStatus={profileSyncStatus} pendingSyncCount={accountPendingSyncCount} onPreferences={savePreferences} onExit={handleExit} onDelete={handleDeleteAccount} canInstall={Boolean(installPrompt)} onInstall={handleInstall} onToast={showToast} recipes={recipes} stories={socialStories} communityAuthorId={communityAuthorId} interactions={socialInteractions} onCreate={(kind) => openStoryComposer(null, kind)} onDeleteStory={handleDeleteStory} onDeletePost={handleDeletePost} onOpenRecipe={(recipe, story) => (story ? openRecipeFromStory(recipe, story) : openRecipe(recipe))} onFavorite={toggleFavorite} onRepost={(recipe) => openStoryComposer(recipe, 'story')} />}
        </main>

        <RecipePickerModal
          open={Boolean(pickerTarget)}
          onClose={() => setPickerTarget(null)}
          date={pickerTarget?.date ?? new Date()}
          meal={pickerTarget?.meal ?? 'dinner'}
          recipes={recipes}
          user={user}
          onSelect={(recipe) => pickerTarget && addRecipeToDate(pickerTarget.date, pickerTarget.meal, recipe, pickerTarget.occurrence)}
        />
        <AutoPlanModal
          open={autoPlanOpen}
          onClose={() => setAutoPlanOpen(false)}
          weekDate={autoPlanDate}
          recipes={recipes}
          user={user}
          existingPlans={user.plans}
          onPreferences={savePreferences}
          onConfirm={(plans) => { savePlans(plans); setAutoPlanOpen(false); showToast('Votre planning multi-pays a été enregistré') }}
        />
      </div>

      <QuickPlanModal open={Boolean(quickPlanRecipe)} onClose={() => setQuickPlanRecipe(null)} recipe={quickPlanRecipe} onConfirm={addRecipeToDate} />
      <SocialStoryComposer open={storyComposerOpen} kind={composerKind} user={user} recipes={recipes} initialRecipe={storyComposerRecipe} onClose={closeStoryComposer} onPublish={handlePublishStory} />
      <div className={`toast ${selectedRecipe ? 'toast--recipe' : ''} ${toast ? 'is-visible' : ''}`} aria-live="polite">{toast}</div>
    </>
  )
}
