package com.jarvis.assistant;

import android.Manifest;
import android.content.Intent;
import android.os.Bundle;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.PermissionState;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

import java.util.ArrayList;
import java.util.Locale;

@CapacitorPlugin(
    name = "JarvisVoice",
    permissions = {
        @Permission(strings = { Manifest.permission.RECORD_AUDIO }, alias = "microphone")
    }
)
public class JarvisVoicePlugin extends Plugin {
    private SpeechRecognizer recognizer;

    @PluginMethod
    public void start(PluginCall call) {
        if (PermissionState.GRANTED != getPermissionState("microphone")) {
            requestPermissionForAlias("microphone", call, "microphonePermissionResult");
            return;
        }
        startRecognition(call);
    }

    @PermissionCallback
    public void microphonePermissionResult(PluginCall call) {
        startRecognition(call);
    }

    private void startRecognition(PluginCall call) {
        if (!SpeechRecognizer.isRecognitionAvailable(getContext())) {
            call.reject("This device does not provide a speech recognition service.");
            return;
        }

        stopRecognizer();
        recognizer = SpeechRecognizer.createSpeechRecognizer(getContext());
        recognizer.setRecognitionListener(new RecognitionListener() {
            @Override public void onReadyForSpeech(Bundle params) { sendState("listening"); }
            @Override public void onBeginningOfSpeech() { sendState("listening"); }
            @Override public void onRmsChanged(float rmsdB) { }
            @Override public void onBufferReceived(byte[] buffer) { }
            @Override public void onEndOfSpeech() { sendState("idle"); }
            @Override public void onError(int error) {
                sendState("idle");
                JSObject event = new JSObject();
                event.put("message", errorMessage(error));
                notifyListeners("voiceError", event);
            }
            @Override public void onResults(Bundle results) {
                sendState("idle");
                ArrayList<String> matches = results.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
                if (matches != null && !matches.isEmpty()) {
                    JSObject event = new JSObject();
                    event.put("value", matches.get(0));
                    notifyListeners("voiceResult", event);
                }
            }
            @Override public void onPartialResults(Bundle partialResults) { }
            @Override public void onEvent(int eventType, Bundle params) { }
        });

        Intent intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
        intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
        intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE, Locale.getDefault());
        intent.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true);
        intent.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1);
        call.resolve();
        sendState("listening");
        recognizer.startListening(intent);
    }

    @PluginMethod
    public void stop(PluginCall call) {
        stopRecognizer();
        sendState("idle");
        call.resolve();
    }

    private void stopRecognizer() {
        if (recognizer != null) {
            try {
                recognizer.stopListening();
                recognizer.destroy();
            } catch (Exception ignored) {
                // The recognizer may already be stopped by the device service.
            }
            recognizer = null;
        }
    }

    private void sendState(String state) {
        JSObject event = new JSObject();
        event.put("value", state);
        notifyListeners("voiceState", event);
    }

    private String errorMessage(int error) {
        switch (error) {
            case SpeechRecognizer.ERROR_AUDIO:
                return "The device could not access microphone audio.";
            case SpeechRecognizer.ERROR_CLIENT:
                return "The speech session was stopped.";
            case SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS:
                return "Microphone permission is required for device speech.";
            case SpeechRecognizer.ERROR_NETWORK:
            case SpeechRecognizer.ERROR_NETWORK_TIMEOUT:
                return "The device speech service is unavailable. Choose local detection instead.";
            case SpeechRecognizer.ERROR_NO_MATCH:
                return "Jarvis could not understand that. Please try again.";
            case SpeechRecognizer.ERROR_RECOGNIZER_BUSY:
                return "The device speech service is busy. Please try again.";
            case SpeechRecognizer.ERROR_SPEECH_TIMEOUT:
                return "No speech was detected. Tap Jarvis and try again.";
            default:
                return "Device speech could not start. Please try again.";
        }
    }

    @Override
    protected void handleOnDestroy() {
        stopRecognizer();
        super.handleOnDestroy();
    }
}
