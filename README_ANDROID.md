# RoadLens: Android Studio Implementation Guide

This project is a React-based web application optimized for automotive use. To integrate this with **Android Studio** for a native experience or Android Auto support, follow these instructions.

## 1. Option A: Trusted Web Activity (TWA)
The easiest way to get this on Android with high performance is via a Trusted Web Activity.

1. **Build the Web App**: Run `npm run build` to get the `dist/` folder.
2. **Use Bubblewrap**: Use [Google's Bubblewrap CLI](https://github.com/GoogleChromeLabs/bubblewrap) to package the URL into an APK.
3. **Android Studio**: The resulting project can be opened in Android Studio to add native features like Bluetooth or Advanced Sensors.

## 2. Option B: Native Android Auto (Kotlin/Java)
If you want a native Android Auto app, you should use the **Android for Cars App Library**.

### Key Logic to Port:
- **Location Tracking**: Use `FusedLocationProviderClient` in Android.
- **AI Backend**: You can call the Gemini API directly from Kotlin using the [Google AI SDK for Android](https://github.com/google/generative-ai-android).
- **Notification Support**: Use `NotificationManager` with the `CarAppService` to show alerts on the car's head unit.

### Example Kotlin Model for Landmarks:
```kotlin
data class Landmark(
    val name: String,
    val description: String,
    val category: String,
    val fact: String
)
```

### Prompt for Gemini in Android:
Use the same prompt found in `src/services/geminiService.ts`:
> "Identify 1-3 famous things, landmarks, or historical sites within a 5km radius of (lat, lng)..."

## 3. UI Implementation
- For the car display, ensure you follow the **Android Auto Design Guidelines**:
  - High contrast (Dark Mode preferred).
  - Large touch targets (minimum 44dp).
  - No complex gestures (simple taps only).
  - Minimal text (use Text-to-Speech for long descriptions).

## 4. Hardware Access
To get speed accurately in Android, request the `ACCESS_FINE_LOCATION` permission and use the `Location.getSpeed()` method.
