package com.roadlens.app

import androidx.car.app.CarContext
import androidx.car.app.Screen
import androidx.car.app.model.*
import androidx.car.app.model.Action
import androidx.car.app.model.Template
import androidx.lifecycle.lifecycleScope
import kotlinx.coroutines.launch

class MainScreen(carContext: CarContext) : Screen(carContext) {
    private var landmarks: List<Landmark> = emptyList()
    private val geminiService = GeminiLandmarkService("YOUR_GEMINI_API_KEY")

    override fun onGetTemplate(): Template {
        val listBuilder = ItemList.Builder()
        
        if (landmarks.isEmpty()) {
            listBuilder.setNoItemsMessage("Scanning for landmarks...")
        } else {
            for (landmark in landmarks) {
                listBuilder.addItem(
                    Row.Builder()
                        .setTitle(landmark.name)
                        .addText("${landmark.category} • ${landmark.distance}")
                        .addText(landmark.fact)
                        .setOnClickListener {
                            // Logic to read aloud using TTS or navigate
                        }
                        .build()
                )
            }
        }

        return ListTemplate.Builder()
            .setSingleList(listBuilder.build())
            .setTitle("Nearby Landmarks")
            .setHeaderAction(Action.APP_ICON)
            .build()
    }

    fun updateLocation(lat: Double, lng: Double) {
        lifecycleScope.launch {
            val results = geminiService.getNearbyLandmarks(lat, lng)
            if (results.isNotEmpty()) {
                landmarks = results
                invalidate() // Refresh the UI
            }
        }
    }
}
