const TOKEN_KEY = 'industrial_screen_token'

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

export function setToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token)
}

export function removeToken(): void {
  localStorage.removeItem(TOKEN_KEY)
}

/** 演示登录：任意非空账号 + 密码 123456 即可通过 */
export function login(username: string, password: string): boolean {
  if (username.trim() && password === '123456') {
    setToken(`${username}-${Date.now()}`)
    return true
  }
  return false
}
