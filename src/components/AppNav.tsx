import { CalendarDays, CirclePlay, Heart, Home, Search, ShoppingBasket, UserRound } from 'lucide-react'
import { BrandMark } from './BrandAssets'

export type AppView = 'home' | 'recipes' | 'planner' | 'social' | 'shopping' | 'favorites' | 'profile'

interface AppNavProps {
  active: AppView
  onChange: (view: AppView) => void
  favoriteCount: number
}

const items = [
  { id: 'home' as const, label: 'Accueil', icon: Home },
  { id: 'recipes' as const, label: 'Recettes', icon: Search },
  { id: 'planner' as const, label: 'Planning', icon: CalendarDays },
  { id: 'social' as const, label: 'Social', icon: CirclePlay },
  { id: 'shopping' as const, label: 'Courses', icon: ShoppingBasket },
  { id: 'favorites' as const, label: 'Favoris', icon: Heart },
  { id: 'profile' as const, label: 'Profil', icon: UserRound },
]

export function AppNav({ active, onChange, favoriteCount }: AppNavProps) {
  return (
    <nav className="app-nav" aria-label="Navigation principale">
      <div className="brand brand--nav" aria-label="Cuisine Commune">
        <span className="brand-mark" aria-hidden="true"><BrandMark eager /></span>
        <span className="brand-copy"><strong>cuisine commune</strong><small>cuisines du monde</small></span>
      </div>
      <div className="app-nav__items">
        {items.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            className={active === id ? 'is-active' : ''}
            data-nav-item={id}
            type="button"
            onClick={() => onChange(id)}
            aria-current={active === id ? 'page' : undefined}
          >
            <span className="nav-icon-wrap">
              <Icon size={21} strokeWidth={active === id ? 2.4 : 1.8} />
              {id === 'favorites' && favoriteCount > 0 && (
                <span className="nav-badge" aria-label={`${favoriteCount} favoris`}>
                  {favoriteCount > 9 ? '9+' : favoriteCount}
                </span>
              )}
            </span>
            <span>{label}</span>
          </button>
        ))}
      </div>
    </nav>
  )
}
