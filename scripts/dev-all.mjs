import { spawn } from 'node:child_process'

const npmCommand = process.platform === 'win32' ? 'npm.cmd' : 'npm'
const children = [
  spawn(process.execPath, ['server/index.mjs'], { stdio: 'inherit' }),
  spawn(npmCommand, ['run', 'dev'], { stdio: 'inherit' }),
]

let stopping = false
const stop = (signal = 'SIGTERM') => {
  if (stopping) return
  stopping = true
  children.forEach((child) => {
    if (child.exitCode === null && child.signalCode === null) child.kill(signal)
  })
}

process.on('SIGINT', () => stop('SIGINT'))
process.on('SIGTERM', () => stop('SIGTERM'))

const firstExit = await new Promise((resolveExit) => {
  children.forEach((child) => {
    child.once('exit', (code, signal) => resolveExit({ code, signal }))
    child.once('error', (error) => resolveExit({ code: 1, error }))
  })
})
stop()

await Promise.all(children.map((child) => {
  if (child.exitCode !== null || child.signalCode !== null) return Promise.resolve()
  return new Promise((resolveExit) => {
    const timeout = setTimeout(() => {
      if (child.exitCode === null && child.signalCode === null) child.kill('SIGKILL')
    }, 5_000)
    child.once('exit', () => {
      clearTimeout(timeout)
      resolveExit()
    })
    child.once('error', () => {
      clearTimeout(timeout)
      resolveExit()
    })
  })
}))

if (firstExit.error) console.error(`Impossible de démarrer Cuisine Commune : ${firstExit.error.message}`)
process.exitCode = firstExit.code ?? (firstExit.signal ? 1 : 0)
