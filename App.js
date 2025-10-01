/**
 * Cavendish Auto Services Mobile App
 * Main Application Entry Point
 */

import React, {useEffect} from 'react'
import {StatusBar, LogBox, AppState} from 'react-native'
import {Provider} from 'react-redux'
import {PersistGate} from 'redux-persist/integration/react'
import {NavigationContainer} from '@react-navigation/native'
import {SafeAreaProvider} from 'react-native-safe-area-context'
import FlashMessage from 'react-native-flash-message'
import {GestureHandlerRootView} from 'react-native-gesture-handler'
import SplashScreen from 'react-native-splash-screen'
import {QueryClient, QueryClientProvider} from '@tanstack/react-query'

// Store and navigation
import {store, persistor} from './src/store/store'
import AppNavigator from './src/navigation/AppNavigator'
import {navigationRef} from './src/navigation/NavigationService'

// Services
import {initializeApp} from './src/services/initialization'
import NotificationService from './src/services/notifications'

// Utils
import {setupErrorHandling} from './src/utils/errorHandling'

// Ignore specific warnings in development
if (__DEV__) {
  LogBox.ignoreLogs([
    'Non-serializable values were found in the navigation state',
    'Require cycle:',
    'Remote debugger',
    'Setting a timer',
  ])
}

// Create React Query client
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 2,
      staleTime: 5 * 60 * 1000, // 5 minutes
      cacheTime: 10 * 60 * 1000, // 10 minutes
    },
  },
})

const App = () => {
  useEffect(() => {
    const initApp = async () => {
      try {
        // Setup error handling
        setupErrorHandling()
        
        // Initialize app services
        await initializeApp()
        
        // Initialize notifications
        await NotificationService.initialize()
        
        // Hide splash screen
        setTimeout(() => {
          SplashScreen.hide()
        }, 1000)
        
        console.log('🚀 Cavendish Auto Services Mobile App initialized successfully')
      } catch (error) {
        console.error('❌ App initialization failed:', error)
        SplashScreen.hide()
      }
    }

    initApp()

    // Handle app state changes
    const handleAppStateChange = (nextAppState) => {
      if (nextAppState === 'active') {
        // App came to foreground
        console.log('📱 App became active')
        NotificationService.setApplicationIconBadgeNumber(0)
      } else if (nextAppState === 'background') {
        // App went to background
        console.log('📱 App went to background')
      }
    }

    const appStateSubscription = AppState.addEventListener('change', handleAppStateChange)

    return () => {
      appStateSubscription?.remove()
    }
  }, [])

  return (
    <GestureHandlerRootView style={{flex: 1}}>
      <SafeAreaProvider>
        <Provider store={store}>
          <PersistGate loading={null} persistor={persistor}>
            <QueryClientProvider client={queryClient}>
              <StatusBar
                barStyle="dark-content"
                backgroundColor="#FFFFFF"
                translucent={false}
              />
              <NavigationContainer ref={navigationRef}>
                <AppNavigator />
              </NavigationContainer>
              <FlashMessage position="top" />
            </QueryClientProvider>
          </PersistGate>
        </Provider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  )
}

export default App
