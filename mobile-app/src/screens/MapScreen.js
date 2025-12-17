import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, Platform } from 'react-native';
import MapView, { Marker, UrlTile } from 'react-native-maps';
import * as Location from 'expo-location';
import axiosInstance from '../config/api';
import { Ionicons } from '@expo/vector-icons';
import SurfaceCard from '../components/SurfaceCard';
import EmptyState from '../components/EmptyState';
import { palette, spacing, typography } from '../theme';

const MapScreen = () => {
  const [locations, setLocations] = useState([]);
  const [userLocation, setUserLocation] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadLocations();
    getUserLocation();
  }, []);

  const getUserLocation = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return;

      const location = await Location.getCurrentPositionAsync({});
      setUserLocation({
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      });
    } catch (error) {
      console.error('Get user location error:', error);
    }
  };

  const loadLocations = async () => {
    try {
      setLoading(true);
      const response = await axiosInstance.get('/api/locations');
      if (response.data) {
        const locs = Array.isArray(response.data)
          ? response.data
          : response.data.locations || [];
        setLocations(locs);
      }
    } catch (error) {
      console.warn('Load locations error:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={palette.primary} />
      </View>
    );
  }

  if (!locations.length) {
    return (
      <View style={styles.container}>
        <EmptyState icon="location-outline" title="Chưa có địa điểm" />
      </View>
    );
  }

  const initialRegion = userLocation || {
    latitude: locations[0]?.latitude || 10.8231,
    longitude: locations[0]?.longitude || 106.6297,
    latitudeDelta: 0.1,
    longitudeDelta: 0.1,
  };

  return (
    <View style={styles.container}>
      <MapView
        // On Android, using Google Maps often requires an API key configured in the native manifest.
        // To ensure tiles render without that, set mapType='none' on Android and rely on UrlTile as base layer.
        mapType={Platform.OS === 'android' ? 'none' : 'standard'}
        style={styles.map}
        initialRegion={initialRegion}
        showsUserLocation={!!userLocation}
        zoomControlEnabled={true}
        toolbarEnabled={true}
      >
        {/* Use OpenStreetMap tiles as a fallback so the map renders without a Google API key */}
        <UrlTile
          urlTemplate="https://a.tile.openstreetmap.org/{z}/{x}/{y}.png"
          maximumZ={19}
          tileSize={256}
        />
        {locations.map((location) => (
          <Marker
            key={location._id || location.id}
            coordinate={{
              latitude: location.latitude || 0,
              longitude: location.longitude || 0,
            }}
            title={location.name}
            description={location.address}
          >
            <View style={styles.marker}>
              <Ionicons name="pin" size={20} color={palette.surface} />
              <Text style={styles.markerText}>{location.name || 'Điểm thu gom'}</Text>
            </View>
          </Marker>
        ))}
      </MapView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: palette.background },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  map: { flex: 1 },
  map: { flex: 1, backgroundColor: 'transparent' },
  marker: {
    backgroundColor: palette.primary,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 6,
  },
  markerText: { color: '#fff', fontSize: 12, fontWeight: '700' },
});

export default MapScreen;
