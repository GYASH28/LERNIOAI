'use client'
import { useSyncExternalStore } from 'react'
const subscribe = () => () => {}
const client = () => true
const server = () => false
/** Never accept credential forms before React can prevent native submission. */
export function useAuthHydrated() { return useSyncExternalStore(subscribe, client, server) }
