/**
 * Cavendish Auto Services Mobile App
 * React Native Entry Point
 */

import {AppRegistry} from 'react-native'
import App from './App'
import {name as appName} from './app.json'

// Register the app
AppRegistry.registerComponent(appName, () => App)
