export function getStorage<T>(key: string, fallback: T): T {
  try {
    const value = uni.getStorageSync(key)
    return value === '' || value === null || value === undefined ? fallback : value as T
  }
  catch {
    return fallback
  }
}

export function setStorage(key: string, value: unknown) {
  try {
    uni.setStorageSync(key, value)
    return true
  }
  catch {
    return false
  }
}

export function removeStorage(key: string) {
  try {
    uni.removeStorageSync(key)
    return true
  }
  catch {
    return false
  }
}
