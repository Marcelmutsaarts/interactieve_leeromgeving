import { useState, useEffect, useCallback } from 'react'

function useLocalStorage<T>(
  key: string,
  initialValue: T,
  debounceMs: number = 500
): [T, (value: T | ((prev: T) => T)) => void] {
  // State to store our value
  const [storedValue, setStoredValue] = useState<T>(() => {
    try {
      const item = window.localStorage.getItem(key)
      return item ? JSON.parse(item) : initialValue
    } catch (error) {
      console.warn(`Error reading localStorage key "${key}":`, error)
      return initialValue
    }
  })

  // Debounced save to localStorage
  const [pendingSave, setPendingSave] = useState<T | null>(null)

  useEffect(() => {
    if (pendingSave === null) return

    const timeoutId = setTimeout(() => {
      try {
        window.localStorage.setItem(key, JSON.stringify(pendingSave))
        setPendingSave(null)
      } catch (error) {
        console.warn(`Error setting localStorage key "${key}":`, error)
      }
    }, debounceMs)

    return () => clearTimeout(timeoutId)
  }, [key, pendingSave, debounceMs])

  // Return a wrapped version of useState's setter function that
  // persists the new value to localStorage with debouncing
  const setValue = useCallback((value: T | ((prev: T) => T)) => {
    try {
      // Allow value to be a function so we have the same API as useState
      const valueToStore = value instanceof Function ? value(storedValue) : value
      
      // Save to state immediately for UI responsiveness
      setStoredValue(valueToStore)
      
      // Queue debounced save to localStorage
      setPendingSave(valueToStore)
    } catch (error) {
      console.warn(`Error updating state for key "${key}":`, error)
    }
  }, [key, storedValue])

  return [storedValue, setValue]
}

export default useLocalStorage