/* eslint-disable react-hooks/exhaustive-deps */
import * as ImagePicker from "expo-image-picker";
import * as Location from "expo-location";
import { Camera, MapPin, X } from "lucide-react-native";
import React, { useEffect, useRef, useState } from "react";
import {
  Alert,
  Image,
  Modal,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import MapView, { Marker, Region } from "react-native-maps";
import { SafeAreaView } from "react-native-safe-area-context";

// Type definitions
interface Coordinate {
  latitude: number;
  longitude: number;
}

interface PhotoMarker {
  id: string;
  coordinate: Coordinate;
  photo: string;
  timestamp: string;
}

export default function TravelSnapMap() {
  const [location, setLocation] = useState<Region | null>(null);
  const [markers, setMarkers] = useState<PhotoMarker[]>([]);
  const [selectedMarker, setSelectedMarker] = useState<PhotoMarker | null>(
    null
  );
  const [showModal, setShowModal] = useState<boolean>(false);
  const [permissionsGranted, setPermissionsGranted] = useState<boolean>(false);
  const mapRef = useRef<MapView>(null);

  useEffect(() => {
    requestPermissions();
  }, []);

  const requestPermissions = async (): Promise<void> => {
    try {
      const locationStatus = await Location.requestForegroundPermissionsAsync();
      const cameraStatus = await ImagePicker.requestCameraPermissionsAsync();
      const mediaStatus =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (
        locationStatus.status === "granted" &&
        cameraStatus.status === "granted" &&
        mediaStatus.status === "granted"
      ) {
        setPermissionsGranted(true);
        getCurrentLocation();
      } else {
        Alert.alert(
          "Permissions Required",
          "This app needs location, camera, and media library permissions to work properly.",
          [{ text: "OK" }]
        );
      }
    } catch (error) {
      console.error("Error requesting permissions:", error);
      Alert.alert("Error", "Failed to request permissions");
    }
  };

  const getCurrentLocation = async (): Promise<void> => {
    try {
      const currentLocation = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });

      const coords: Region = {
        latitude: currentLocation.coords.latitude,
        longitude: currentLocation.coords.longitude,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      };

      setLocation(coords);

      if (mapRef.current) {
        mapRef.current.animateToRegion(coords, 1000);
      }
    } catch (error) {
      console.error("Error getting location:", error);
      Alert.alert("Error", "Failed to get current location");
    }
  };

  const handleAddPhoto = (): void => {
    Alert.alert(
      "Add Photo",
      "Choose an option",
      [
        {
          text: "Take Photo",
          onPress: takePhoto,
        },
        {
          text: "Choose from Gallery",
          onPress: pickImage,
        },
        {
          text: "Cancel",
          style: "cancel",
        },
      ],
      { cancelable: true }
    );
  };

  const takePhoto = async (): Promise<void> => {
    try {
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        addMarkerWithPhoto(result.assets[0].uri);
      }
    } catch (error) {
      console.error("Error taking photo:", error);
      Alert.alert("Error", "Failed to take photo");
    }
  };

  const pickImage = async (): Promise<void> => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        addMarkerWithPhoto(result.assets[0].uri);
      }
    } catch (error) {
      console.error("Error picking image:", error);
      Alert.alert("Error", "Failed to pick image");
    }
  };

  const addMarkerWithPhoto = async (photoUri: string): Promise<void> => {
    try {
      const currentLocation = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });

      const newMarker: PhotoMarker = {
        id: Date.now().toString(),
        coordinate: {
          latitude: currentLocation.coords.latitude,
          longitude: currentLocation.coords.longitude,
        },
        photo: photoUri,
        timestamp: new Date().toLocaleString(),
      };

      setMarkers([...markers, newMarker]);
      Alert.alert("Success", "Photo marker added!");
    } catch (error) {
      console.error("Error adding marker:", error);
      Alert.alert("Error", "Failed to add photo marker");
    }
  };

  const handleMarkerPress = (marker: PhotoMarker): void => {
    setSelectedMarker(marker);
    setShowModal(true);
  };

  if (!permissionsGranted || !location) {
    return (
      <View className="flex-1 bg-white">
        <View className="flex-1 justify-center items-center bg-white px-5">
          <MapPin size={64} color="#4A90E2" />
          <Text className="text-xl font-semibold text-gray-800 mt-5">
            {!permissionsGranted
              ? "Requesting Permissions..."
              : "Getting Your Location..."}
          </Text>
          <Text className="text-sm text-gray-600 mt-2 text-center">
            Please allow location and media access
          </Text>
        </View>
      </View>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-white" edges={["top"]}>
      <MapView
        ref={mapRef}
        style={{ flex: 1 }} // Add this line
        initialRegion={location}
        showsUserLocation
        showsMyLocationButton
      >
        {markers.map((marker) => (
          <Marker
            key={marker.id}
            coordinate={marker.coordinate}
            onPress={() => handleMarkerPress(marker)}
          >
            <View className="w-[50px] h-[50px] rounded-full overflow-hidden border-3 border-white shadow-lg">
              <Image source={{ uri: marker.photo }} className="w-full h-full" />
            </View>
          </Marker>
        ))}
      </MapView>

      {/* <View className="absolute top-16 left-5 right-5 bg-white rounded-xl p-4 shadow-lg">
        <Text className="text-xl font-bold text-gray-800">Travel Snap Map</Text>
        <Text className="text-sm text-gray-600 mt-1">
          {markers.length} {markers.length === 1 ? "photo" : "photos"} added
        </Text>
      </View> */}

      <TouchableOpacity
        className="absolute bottom-8 self-center bg-blue-500 flex-row items-center px-6 py-4 rounded-full shadow-xl"
        onPress={handleAddPhoto}
      >
        <Camera size={24} color="#FFFFFF" />
        <Text className="text-white text-base font-semibold ml-2">
          Add Photo
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        className="absolute bottom-8 right-5 bg-white w-14 h-14 rounded-full justify-center items-center shadow-lg"
        onPress={getCurrentLocation}
      >
        <MapPin size={24} color="#4A90E2" />
      </TouchableOpacity>

      <Modal
        visible={showModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowModal(false)}
        statusBarTranslucent
      >
        <View className="flex-1 bg-black/70 justify-center items-center px-5">
          <View className="bg-white rounded-2xl p-5 w-full max-w-[400px] shadow-2xl">
            <TouchableOpacity
              className="absolute top-3 right-3 z-10 bg-gray-100 rounded-full p-2"
              onPress={() => setShowModal(false)}
            >
              <X size={24} color="#666" />
            </TouchableOpacity>

            {selectedMarker && (
              <>
                <Image
                  source={{ uri: selectedMarker.photo }}
                  className="w-full h-[300px] rounded-xl mb-4"
                />
                <View className="px-2">
                  <Text className="text-xs font-semibold text-gray-500 mt-2 uppercase">
                    Location:
                  </Text>
                  <Text className="text-base text-gray-800 mt-1">
                    {selectedMarker.coordinate.latitude.toFixed(6)},{" "}
                    {selectedMarker.coordinate.longitude.toFixed(6)}
                  </Text>
                  <Text className="text-xs font-semibold text-gray-500 mt-2 uppercase">
                    Time:
                  </Text>
                  <Text className="text-base text-gray-800 mt-1">
                    {selectedMarker.timestamp}
                  </Text>
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
