import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import axiosInstance from '../config/api';
import { format } from 'date-fns';
import { Ionicons } from '@expo/vector-icons';
import SurfaceCard from '../components/SurfaceCard';
import SectionHeader from '../components/SectionHeader';
import EmptyState from '../components/EmptyState';
import Badge from '../components/Badge';
import { palette, spacing, typography } from '../theme';

const CollectionHistoryScreen = () => {
  const [collections, setCollections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadCollections();
  }, []);

  const loadCollections = async () => {
    try {
      setLoading(true);
      const response = await axiosInstance.get('/api/collections');
      if (response.data.collections) {
        setCollections(response.data.collections);
      }
    } catch (error) {
      console.error('Load collections error:', error);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadCollections();
    setRefreshing(false);
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={palette.primary} />
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{ padding: spacing.lg }}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      <SectionHeader title="Lịch sử thu gom" subtitle="Xem các lần thu gom của bạn" />

      {collections.length === 0 ? (
        <EmptyState icon="reload-outline" title="Chưa có lịch sử thu gom" />
      ) : (
        collections.map((item) => (
          <SurfaceCard key={item._id} style={styles.item}>
            <View style={styles.itemHeader}>
              <View style={styles.iconBadge}>
                <Ionicons
                  name={
                    item.method === 'manual'
                      ? 'hand-left-outline'
                      : item.method === 'scan'
                      ? 'qr-code-outline'
                      : 'flash-outline'
                  }
                  size={22}
                  color={palette.primary}
                />
              </View>
              <View style={styles.itemInfo}>
                <Text style={styles.itemTitle}>
                  {item.method === 'manual'
                    ? 'Thu gom thủ công'
                    : item.method === 'scan'
                    ? 'Quét QR'
                    : 'Tự động'}
                </Text>
                <Text style={styles.itemDate}>
                  {format(new Date(item.createdAt), 'dd/MM/yyyy HH:mm')}
                </Text>
              </View>
              <Badge label={`+${item.totalPoints || 0}`} tone="success" />
            </View>

            {item.items && item.items.length > 0 && (
              <View style={styles.itemsList}>
                {item.items.map((pin, index) => (
                  <Text key={index} style={styles.itemText}>
                    {pin.pinType}: {pin.quantity} pin
                  </Text>
                ))}
              </View>
            )}

            {item.location && (
              <View style={styles.locationContainer}>
                <Ionicons name="location" size={16} color={palette.subtext} />
                <Text style={styles.locationText}>{item.location}</Text>
              </View>
            )}

            <View style={styles.statusContainer}>
              <Badge
                label={item.status === 'completed' ? 'Hoàn thành' : 'Đang chờ'}
                tone={item.status === 'completed' ? 'success' : 'warning'}
              />
            </View>
          </SurfaceCard>
        ))
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: palette.background },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  item: { marginBottom: spacing.md },
  itemHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.sm },
  iconBadge: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: `${palette.primary}12`,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemInfo: { flex: 1 },
  itemTitle: { ...typography.body, fontWeight: '700' },
  itemDate: { ...typography.caption, marginTop: 2 },
  itemsList: { marginTop: spacing.sm, gap: 4 },
  itemText: { ...typography.body, color: palette.subtext },
  locationContainer: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: spacing.sm },
  locationText: { ...typography.caption, flex: 1 },
  statusContainer: { marginTop: spacing.sm, alignItems: 'flex-end' },
});

export default CollectionHistoryScreen;
