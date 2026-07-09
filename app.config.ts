export default {
  expo: {
    name: 'Bujet',
    slug: 'bujet',
    version: '1.0.0',
    orientation: 'portrait',
    icon: './assets/images/icon.png',
    scheme: 'bujet',
    userInterfaceStyle: 'automatic',
    ios: {
      bundleIdentifier: 'app.bujet',
      icon: './assets/images/icon.png',
      usesAppleSignIn: true,
    },
    android: {
      package: 'app.bujet',
      adaptiveIcon: {
        backgroundColor: '#FF5F65',
        foregroundImage: './assets/images/logo.png',
        monochromeImage: './assets/images/android-icon-monochrome.png',
      },
      predictiveBackGestureEnabled: false,
    },
    web: {
      output: 'static',
      favicon: './assets/images/favicon.png',
    },
    plugins: [
      'expo-router',
      [
        'expo-splash-screen',
        {
          backgroundColor: '#FFF8F3',
          image: './assets/images/logo.png',
          imageWidth: 120,
        },
      ],
      [
        'expo-secure-store',
        {
          configureAndroidBackup: true,
        },
      ],
      'expo-notifications',
      'expo-localization',
      'expo-apple-authentication',
      [
        '@react-native-google-signin/google-signin',
        {
          iosUrlScheme:
            process.env.EXPO_PUBLIC_GOOGLE_IOS_URL_SCHEME ??
            'com.googleusercontent.apps.your-ios-client-id',
        },
      ],
    ],
    experiments: {
      typedRoutes: true,
      reactCompiler: true,
    },
  },
};
