import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import { useAuth } from '../contexts/AuthContext';
import { usePin } from '../contexts/PinContext';
import * as Location from 'expo-location';
import * as ImagePicker from 'expo-image-picker';
import { Camera } from 'expo-camera';
import { BarCodeScanner } from 'expo-barcode-scanner';
import { Modal } from 'react-native';
import axiosInstance from '../config/api';
import Toast from 'react-native-toast-message';
import { Ionicons } from '@expo/vector-icons';
import SurfaceCard from '../components/SurfaceCard';
import SectionHeader from '../components/SectionHeader';
import PrimaryButton from '../components/PrimaryButton';
import Badge from '../components/Badge';
import { palette, spacing, radius, typography } from '../theme';

const PinCollectionScreen = () => {
  const { user, fetchMe } = useAuth();
  const { pinTypes, manualPinTypes } = usePin();
  const [activeTab, setActiveTab] = useState('manual');
  const [selectedPin, setSelectedPin] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [photo, setPhoto] = useState(null);
  const [scanResult, setScanResult] = useState(null);
  const [detecting, setDetecting] = useState(false);
  const [currentLocation, setCurrentLocation] = useState(null);
  const [locationLoading, setLocationLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [businesses, setBusinesses] = useState([]);
  const [selectedBusinessId, setSelectedBusinessId] = useState('');
  const [hasScannerPermission, setHasScannerPermission] = useState(null);
  const [showScanner, setShowScanner] = useState(false);
  const [scanning, setScanning] = useState(false);

  useEffect(() => {
    if (user && user._id) {
      getCurrentLocation();
      loadBusinesses();
    }
  }, [user?._id]);

  const getCurrentLocation = async () => {
    try {
      setLocationLoading(true);
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Toast.show({
          type: 'error',
          text1: 'Lỗi',
          text2: 'Cần quyền truy cập vị trí',
        });
        return;
      }

      const location = await Location.getCurrentPositionAsync({});
      const { latitude, longitude } = location.coords;
      
      // Use coordinates directly (avoid CORS issues with OpenStreetMap)
      // Backend can handle geocoding if needed
      const address = `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;
      
      setCurrentLocation({
        address: String(address), // Ensure it's always a string
        latitude,
        longitude,
      });
    } catch (error) {
      console.warn('Location error:', error);
      Toast.show({
        type: 'error',
        text1: 'Lỗi',
        text2: 'Không thể lấy vị trí',
      });
    } finally {
      setLocationLoading(false);
    }
  };

  const loadBusinesses = async () => {
    try {
      const response = await axiosInstance.get('/api/businesses');
      if (response.data.businesses) {
        setBusinesses(response.data.businesses);
      }
    } catch (error) {
      console.error('Load businesses error:', error);
    }
  };

  const pickImage = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Toast.show({
          type: 'error',
          text1: 'Lỗi',
          text2: 'Cần quyền truy cập thư viện ảnh',
        });
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled) {
        setPhoto(result.assets[0]);
      }
    } catch (error) {
      console.error('Pick image error:', error);
    }
  };

  useEffect(() => {
    (async () => {
      try {
        const { status } = await BarCodeScanner.requestPermissionsAsync();
        setHasScannerPermission(status === 'granted');
      } catch (e) {
        console.warn('Barcode permission error', e);
        setHasScannerPermission(false);
      }
    })();
  }, []);

  const takePhoto = async () => {
    try {
      const { status } = await Camera.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        Toast.show({
          type: 'error',
          text1: 'Lỗi',
          text2: 'Cần quyền truy cập camera',
        });
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled) {
        setPhoto(result.assets[0]);
      }
    } catch (error) {
      console.error('Take photo error:', error);
    }
  };

  const mapDetectionToPin = (label = '') => {
    const key = label.toLowerCase();
    if (key.includes('aa') && !key.includes('aaa')) return manualPinTypes.find(p => p.name.toLowerCase().includes('aa'));
    if (key.includes('aaa')) return manualPinTypes.find(p => p.name.toLowerCase().includes('aaa'));
    if (key.includes('9v')) return manualPinTypes.find(p => p.name.toLowerCase().includes('9v'));
    if (key.includes('c')) return manualPinTypes.find(p => p.name.toLowerCase().includes('pin c'));
    if (key.includes('d')) return manualPinTypes.find(p => p.name.toLowerCase().includes('pin d'));
    return null;
  };

  const handleDetect = async () => {
    if (!photo) {
      Toast.show({ type: 'error', text1: 'Lỗi', text2: 'Vui lòng chụp hoặc chọn ảnh trước' });
      return;
    }
    setDetecting(true);
    try {
      const formData = new FormData();
      formData.append('image', {
        uri: photo.uri,
        type: 'image/jpeg',
        name: 'scan.jpg',
      });
      const res = await axiosInstance.post('/api/scan/pin', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        transformRequest: (data) => data,
      });
      setScanResult(res.data);
      const firstDetection = res.data?.detections?.[0];
      if (firstDetection) {
        const label = firstDetection.label || firstDetection.class || firstDetection.name || '';
        const matched = mapDetectionToPin(label);
        if (matched) setSelectedPin(matched);
        if (firstDetection.count) setQuantity(firstDetection.count);
      }
      Toast.show({ type: 'success', text1: 'Nhận diện xong', text2: 'Đã phân tích hình ảnh pin' });
    } catch (err) {
      console.warn('Detect pin error', err);
      const msg = err.response?.data?.error || err.message || 'Không nhận diện được ảnh';
      Toast.show({ type: 'error', text1: 'Lỗi', text2: msg });
    } finally {
      setDetecting(false);
    }
  };

  const handleSubmit = async () => {
    if (!selectedPin) {
      Toast.show({
        type: 'error',
        text1: 'Lỗi',
        text2: 'Vui lòng chọn loại pin',
      });
      return;
    }

    if (activeTab === 'manual' && !photo) {
      Toast.show({
        type: 'error',
        text1: 'Lỗi',
        text2: 'Vui lòng chụp hoặc chọn ảnh',
      });
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      
      const items = [{
        pinType: selectedPin.name,
        quantity: Number(quantity),
        points: Number(selectedPin.points),
      }];

      const totalPoints = selectedPin.points * quantity;

      formData.append('method', activeTab);
      formData.append('items', JSON.stringify(items));
      formData.append('totalPoints', totalPoints.toString());

      if (photo) {
        formData.append('photos', {
          uri: photo.uri,
          type: 'image/jpeg',
          name: 'photo.jpg',
        });
      }

      if (currentLocation) {
        formData.append('location', currentLocation.address);
        formData.append('latitude', currentLocation.latitude.toString());
        formData.append('longitude', currentLocation.longitude.toString());
      }

      if (selectedBusinessId) {
        formData.append('businessId', selectedBusinessId);
      }

      const response = await axiosInstance.post('/api/collections', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      if (response.data) {
        Toast.show({
          type: 'success',
          text1: 'Thành công',
          text2: 'Thu gom pin thành công!',
        });
        
        // Reset form
        setSelectedPin(null);
        setQuantity(1);
        setPhoto(null);
        
        // Refresh user points
        await fetchMe();
      }
    } catch (error) {
      const errorMessage = error.response?.data?.message || error.message || 'Có lỗi xảy ra';
      Toast.show({
        type: 'error',
        text1: 'Lỗi',
        text2: errorMessage,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleBarCodeScanned = async ({ data, type }) => {
    if (!data) return;
    setShowScanner(false);
    setScanning(true);
    try {
      const resp = await axiosInstance.post('/api/locations/check-in', { qrCode: data });
      const d = resp.data;
      Toast.show({ type: 'success', text1: 'Check-in thành công', text2: d.message || `Bạn nhận được ${d.pointsEarned} điểm` });
      if (typeof fetchMe === 'function') await fetchMe();
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Check-in thất bại';
      Toast.show({ type: 'error', text1: 'Lỗi', text2: msg });
    } finally {
      setScanning(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: spacing.lg }}>
      <SectionHeader title="Thu gom pin" subtitle="Gửi yêu cầu thu gom và nhận điểm" />

      <SurfaceCard style={styles.tabsCard}>
        <View style={styles.tabs}>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'manual' && styles.tabActive]}
            onPress={() => setActiveTab('manual')}
          >
            <Text style={[styles.tabText, activeTab === 'manual' && styles.tabTextActive]}>
              Thủ công
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'scan' && styles.tabActive]}
            onPress={() => setActiveTab('scan')}
          >
            <Text style={[styles.tabText, activeTab === 'scan' && styles.tabTextActive]}>
              Quét QR
            </Text>
          </TouchableOpacity>
        </View>
      </SurfaceCard>

      {activeTab === 'manual' && (
        <>
          <SurfaceCard style={styles.section}>
            <SectionHeader title="Chọn loại pin" subtitle="Chọn loại phù hợp để tính điểm" />
            <View style={styles.pinTypes}>
              {manualPinTypes.map((pin) => (
                <TouchableOpacity
                  key={pin.id}
                  style={[
                    styles.pinTypeCard,
                    selectedPin?.id === pin.id && styles.pinTypeCardActive,
                  ]}
                  onPress={() => setSelectedPin(pin)}
                >
                  <Text style={styles.pinTypeName}>{pin.name}</Text>
                  <Badge label={`${pin.points} điểm`} tone="success" />
                </TouchableOpacity>
              ))}
            </View>
          </SurfaceCard>

          <SurfaceCard style={styles.section}>
            <SectionHeader title="Số lượng" />
            <View style={styles.quantityContainer}>
              <TouchableOpacity
                style={styles.quantityButton}
                onPress={() => setQuantity(Math.max(1, quantity - 1))}
              >
                <Ionicons name="remove" size={20} color={palette.text} />
              </TouchableOpacity>
              <TextInput
                style={styles.quantityInput}
                value={quantity.toString()}
                onChangeText={(text) => {
                  const num = parseInt(text) || 1;
                  setQuantity(Math.max(1, num));
                }}
                keyboardType="numeric"
              />
              <TouchableOpacity
                style={styles.quantityButton}
                onPress={() => setQuantity(quantity + 1)}
              >
                <Ionicons name="add" size={20} color={palette.text} />
              </TouchableOpacity>
            </View>
          </SurfaceCard>

          <SurfaceCard style={styles.section}>
            <SectionHeader title="Ảnh minh chứng" />
            <View style={styles.photoContainer}>
              {photo ? (
                <View style={styles.photoPreview}>
                  <Text style={styles.photoText}>Đã chọn ảnh</Text>
                  <TouchableOpacity
                    style={styles.removePhotoButton}
                    onPress={() => setPhoto(null)}
                  >
                    <Ionicons name="close" size={20} color="#fff" />
                  </TouchableOpacity>
                </View>
              ) : (
                <View style={styles.photoButtons}>
                  <TouchableOpacity style={styles.photoButton} onPress={takePhoto}>
                    <Ionicons name="camera" size={24} color={palette.primary} />
                    <Text style={styles.photoButtonText}>Chụp ảnh</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.photoButton} onPress={pickImage}>
                    <Ionicons name="image" size={24} color={palette.primary} />
                    <Text style={styles.photoButtonText}>Chọn ảnh</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
            {photo ? (
              <TouchableOpacity
                style={[styles.detectBtn, detecting && styles.buttonDisabled]}
                onPress={handleDetect}
                disabled={detecting}
              >
                {detecting ? <ActivityIndicator color="#fff" /> : <Text style={styles.detectText}>Nhận diện pin (AI)</Text>}
              </TouchableOpacity>
            ) : null}
            {scanResult?.detections?.length ? (
              <View style={styles.detectResult}>
                <Text style={styles.detectTitle}>Kết quả nhận diện:</Text>
                {scanResult.detections.map((d, idx) => (
                  <Text key={idx} style={styles.detectLine}>
                    {(d.label || d.class || d.name || 'Pin')} {d.confidence ? `- ${(d.confidence * 100).toFixed(1)}%` : ''}
                  </Text>
                ))}
              </View>
            ) : null}
          </SurfaceCard>

          <SurfaceCard style={styles.section}>
            <SectionHeader title="Vị trí" />
            {locationLoading ? (
              <ActivityIndicator size="small" color={palette.primary} />
            ) : (
              <View style={styles.locationContainer}>
                <Ionicons name="location" size={20} color={palette.subtext} />
                <Text style={styles.locationText}>
                  {currentLocation?.address || 'Đang lấy vị trí...'}
                </Text>
                <TouchableOpacity onPress={getCurrentLocation}>
                  <Ionicons name="refresh" size={20} color={palette.primary} />
                </TouchableOpacity>
              </View>
            )}
          </SurfaceCard>

          {businesses && businesses.length > 0 && (
            <SurfaceCard style={styles.section}>
              <SectionHeader title="Chọn doanh nghiệp" />
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
                {businesses.map(b => (
                  <TouchableOpacity
                    key={b._id || b.id}
                    style={[styles.businessOption, selectedBusinessId === (b._id || b.id) && styles.businessOptionActive]}
                    onPress={() => setSelectedBusinessId(b._id || b.id)}
                  >
                    <Text style={styles.businessText}>{b.companyName || b.name}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </SurfaceCard>
          )}

          {selectedPin && (
            <SurfaceCard style={styles.section}>
              <SectionHeader title="Tổng điểm" />
              <Text style={styles.summaryText}>{selectedPin.points * quantity} điểm</Text>
            </SurfaceCard>
          )}

          <PrimaryButton
            title="Gửi yêu cầu"
            onPress={handleSubmit}
            loading={submitting}
            disabled={submitting}
          />
        </>
      )}

      {activeTab === 'scan' && (
        <SurfaceCard style={styles.section}>
          <Text style={styles.scanText}>Quét QR để check-in tại điểm thu gom và nhận điểm</Text>
          <View style={{ marginTop: spacing.md }}>
            <PrimaryButton title="Mở máy quét QR" onPress={() => setShowScanner(true)} />
          </View>
        </SurfaceCard>
      )}

      {/* QR Scanner Modal */}
      <Modal visible={showScanner} animationType="slide" onRequestClose={() => setShowScanner(false)}>
        <View style={{ flex: 1, backgroundColor: '#000' }}>
          <BarCodeScanner
            onBarCodeScanned={scanning ? undefined : handleBarCodeScanned}
            style={{ flex: 1 }}
          />
          <View style={{ position: 'absolute', top: 40, right: 20 }}>
            <TouchableOpacity onPress={() => setShowScanner(false)} style={{ backgroundColor: 'rgba(0,0,0,0.5)', padding: 10, borderRadius: 20 }}>
              <Ionicons name="close" size={24} color="#fff" />
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: palette.background },
  tabsCard: { marginBottom: spacing.md },
  tabs: {
    flexDirection: 'row',
    backgroundColor: palette.surface,
    borderRadius: radius.md,
  },
  tab: {
    flex: 1,
    padding: spacing.md,
    alignItems: 'center',
    borderRadius: radius.md,
    backgroundColor: 'transparent',
  },
  tabActive: {
    backgroundColor: `${palette.primary}15`,
  },
  tabText: {
    fontSize: 16,
    color: palette.text,
    fontWeight: '600',
  },
  tabTextActive: {
    color: palette.primary,
  },
  section: { marginBottom: spacing.md },
  pinTypes: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  pinTypeCard: {
    width: '48%',
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.surface,
    gap: spacing.xs,
  },
  pinTypeCardActive: {
    borderColor: palette.primary,
    backgroundColor: `${palette.primary}10`,
  },
  pinTypeName: { ...typography.body, fontWeight: '700' },
  quantityContainer: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  quantityButton: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: `${palette.primary}10`,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quantityInput: {
    flex: 1,
    textAlign: 'center',
    fontSize: 18,
    fontWeight: '700',
    padding: spacing.sm,
    borderWidth: 1,
    borderColor: palette.border,
    borderRadius: radius.md,
    backgroundColor: palette.surface,
  },
  photoContainer: { marginTop: spacing.sm },
  photoButtons: { flexDirection: 'row', gap: spacing.md },
  photoButton: {
    flex: 1,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: palette.primary,
    alignItems: 'center',
    backgroundColor: `${palette.primary}08`,
    gap: 6,
  },
  photoButtonText: { color: palette.primary, fontWeight: '700' },
  photoPreview: {
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: palette.primary,
    alignItems: 'center',
    position: 'relative',
  },
  photoText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  removePhotoButton: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(0,0,0,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  locationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.sm,
    backgroundColor: `${palette.primary}08`,
    borderRadius: radius.md,
  },
  locationText: { flex: 1, color: palette.text },
  businessText: { fontSize: 14, color: palette.text },
  businessOption: {
    padding: spacing.sm,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: palette.border,
    marginRight: spacing.sm,
    marginBottom: spacing.sm,
    backgroundColor: palette.surface,
  },
  businessOptionActive: {
    borderColor: palette.primary,
    backgroundColor: `${palette.primary}10`,
  },
  summaryText: { fontSize: 20, fontWeight: '700', color: palette.primary, textAlign: 'center' },
  detectBtn: {
    marginTop: spacing.sm,
    backgroundColor: palette.primary,
    padding: spacing.md,
    borderRadius: radius.md,
    alignItems: 'center',
  },
  buttonDisabled: { opacity: 0.6 },
  detectText: { color: '#fff', fontWeight: '700' },
  detectResult: {
    marginTop: spacing.sm,
    backgroundColor: '#f0fdf4',
    borderRadius: radius.md,
    padding: spacing.sm,
  },
  detectTitle: { ...typography.caption, fontWeight: '700', marginBottom: 4 },
  detectLine: { ...typography.caption },
  scanText: { fontSize: 16, color: palette.subtext, textAlign: 'center' },
});

export default PinCollectionScreen;
