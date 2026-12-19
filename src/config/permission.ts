/**
 * 角色与用户权限（本地数据源）
 * ------------------------------------------------------------------
 * 角色保存授权的菜单 key，用户绑定角色；当前用户的角色决定左侧菜单和可达路由。
 * 这里只存字符串 key，不依赖菜单组件，避免和 menu.ts 互相引用。
 */

export interface SysRole {
  id: string
  name: string
  desc: string
  /** 授权的菜单 key；'*' 表示全部菜单，仅内置管理员使用 */
  menuKeys: string[]
  builtin?: boolean
}

export interface SysUser {
  id: string
  name: string
  account: string
  roleId: string
  status: 'active' | 'disabled'
}

export interface CurrentUserView extends SysUser {
  roleName: string
}

export interface RoleMenuPayload {
  id: string
  menuKeys: string[]
}

export interface UserRolePayload {
  id: string
  roleId: string
}

const ROLES_KEY = 'smartpulse-roles'
const USERS_KEY = 'smartpulse-users'
const CURRENT_USER_KEY = 'smartpulse-current-user'

const defaultRoles: SysRole[] = [
  { id: 'admin', name: '超级管理员', desc: '拥有全部菜单，权限不可修改', menuKeys: ['*'], builtin: true },
  {
    id: 'production', name: '生产主管', desc: '首页、生产、设备与能源模块',
    menuKeys: [
      'Home', 'Production', 'ProductionOverview', 'WorkOrder',
      'Scheduling', 'PlanBoard', 'Dispatch',
      'Device', 'DeviceList', 'DeviceMonitor', 'Maintenance',
      'Energy', 'EnergyOverview', 'EnergyAnalysis',
      'Agent', 'AgentChat',
    ],
  },
  {
    id: 'quality', name: '质检员', desc: '首页、质量与工单模块',
    menuKeys: [
      'Home', 'Quality', 'QualityCheck', 'Traceability',
      'Production', 'ProductionOverview', 'WorkOrder',
      'Agent', 'AgentChat',
    ],
  },
  { id: 'operator', name: '操作员', desc: '首页、产线总览与 AI 助手', menuKeys: ['Home', 'Production', 'ProductionOverview', 'Agent', 'AgentChat'] },
]

const defaultUsers: SysUser[] = [
  { id: 'u1', name: '宋腾', account: 'admin', roleId: 'admin', status: 'active' },
  { id: 'u2', name: '李娜', account: 'lina', roleId: 'production', status: 'active' },
  { id: 'u3', name: '王强', account: 'wangqiang', roleId: 'quality', status: 'active' },
  { id: 'u4', name: '赵敏', account: 'zhaomin', roleId: 'operator', status: 'active' },
]

function read<T>(key: string, fallback: T): T {
  const raw = localStorage.getItem(key)
  return raw ? (JSON.parse(raw) as T) : fallback
}

export function loadRoles(): SysRole[] {
  return read(ROLES_KEY, defaultRoles)
}

export function saveRoles(list: SysRole[]): void {
  localStorage.setItem(ROLES_KEY, JSON.stringify(list))
}

export function loadUsers(): SysUser[] {
  return read(USERS_KEY, defaultUsers)
}

export function saveUsers(list: SysUser[]): void {
  localStorage.setItem(USERS_KEY, JSON.stringify(list))
}

export function getCurrentUser(): CurrentUserView {
  const id = localStorage.getItem(CURRENT_USER_KEY) || 'u1'
  const user = loadUsers().find((u) => u.id === id) ?? defaultUsers[0]
  const role = loadRoles().find((r) => r.id === user.roleId) ?? defaultRoles[0]
  return { ...user, roleName: role.name }
}

export function setCurrentUserId(id: string): void {
  localStorage.setItem(CURRENT_USER_KEY, id)
}

export function resetAccessConfig(): void {
  localStorage.removeItem(ROLES_KEY)
  localStorage.removeItem(USERS_KEY)
  localStorage.removeItem(CURRENT_USER_KEY)
}

/** 当前角色授权的菜单 key；null 表示全部菜单 */
export function getAllowedMenuKeys(): string[] | null {
  const user = getCurrentUser()
  const keys = loadRoles().find((r) => r.id === user.roleId)?.menuKeys ?? []
  return keys.includes('*') ? null : keys
}
