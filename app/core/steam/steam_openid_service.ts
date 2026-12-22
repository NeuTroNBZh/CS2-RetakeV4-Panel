import logger from '@adonisjs/core/services/logger'
import env from '#start/env'
import { buildLoginUrl, STEAM_OPENID_ENDPOINT, verifyAssertion } from '#core/steam/openid'

export class SteamOpenId {
  private callbackUrl(state: string): string {
    const url = new URL('/auth/steam/callback', env.get('APP_URL'))
    url.searchParams.set('state', state)
    return url.toString()
  }

  loginUrl(state: string): string {
    return buildLoginUrl(this.callbackUrl(state), new URL(env.get('APP_URL')).origin)
  }

  // `state` is the value kept in the browser's session: an answer obtained by someone else does not match it.
  async verify(query: Record<string, unknown>, state: string): Promise<string | null> {
    return verifyAssertion(
      query,
      this.callbackUrl(state),
      async (body) => {
        const response = await fetch(STEAM_OPENID_ENDPOINT, {
          method: 'POST',
          body,
          signal: AbortSignal.timeout(10000),
        })
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`)
        }
        return response.text()
      },
      (reason) => logger.warn({ reason }, 'Steam login rejected')
    )
  }
}
