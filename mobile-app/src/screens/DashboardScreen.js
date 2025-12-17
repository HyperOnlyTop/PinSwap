import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { useAuth } from '../contexts/AuthContext';
import axiosInstance from '../config/api';
import { Ionicons } from '@expo/vector-icons';
import { format } from 'date-fns';
import SurfaceCard from '../components/SurfaceCard';
import SectionHeader from '../components/SectionHeader';
import EmptyState from '../components/EmptyState';
import Badge from '../components/Badge';
import { palette, spacing, typography } from '../theme';

const DashboardScreen = ({ navigation }) => {
  const { user } = useAuth();
  const [collectionHistory, setCollectionHistory] = useState([]);
  const [exchangeHistory, setExchangeHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const collectionsRes = await axiosInstance.get('/api/collections');
      if (collectionsRes.data.collections) setCollectionHistory(collectionsRes.data.collections);
      const exchangesRes = await axiosInstance.get('/api/vouchers/history/me');
      if (Array.isArray(exchangesRes.data)) setExchangeHistory(exchangesRes.data);
    } catch (err) {
      console.error('Fetch dashboard data error:', err);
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

  const totalPointsEarned = collectionHistory.reduce((sum, item) => sum + (item.totalPoints || 0), 0);
  const totalPointsUsed = exchangeHistory.reduce((sum, item) => sum + (item.pointsUsed || 0), 0);
  const totalPinsCollected = collectionHistory.reduce((sum, item) => {
    return sum + (item.items || []).reduce((s, i) => s + (i.quantity || 0), 0);
  }, 0);

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: spacing.lg }}>
      <SurfaceCard style={styles.hero}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Dashboard</Text>
          <Text style={styles.subtitle}>Tổng quan điểm và hoạt động</Text>
          <View style={styles.pointsRow}>
            <Ionicons name="star" size={22} color="#ffc107" />
            <Text style={styles.points}>{user?.points || 0} điểm</Text>
          </View>
          <View style={styles.heroActions}>
            <TouchableOpacity onPress={() => navigation.navigate('Collection')}>
              <Text style={styles.link}>Thu gom ngay</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => navigation.navigate('Vouchers')}>
              <Text style={styles.link}>Đổi voucher</Text>
            </TouchableOpacity>
          </View>
        </View>
      </SurfaceCard>

      <View style={styles.statsRow}>
        <SurfaceCard style={styles.statCard}>
          <Ionicons name="trending-up" size={28} color={palette.primary} />
          <Text style={styles.statValue}>{totalPointsEarned}</Text>
          <Text style={styles.statLabel}>Điểm đã tích</Text>
        </SurfaceCard>
        <SurfaceCard style={styles.statCard}>
          <Ionicons name="gift" size={28} color={palette.warning} />
          <Text style={styles.statValue}>{totalPointsUsed}</Text>
          <Text style={styles.statLabel}>Điểm đã dùng</Text>
        </SurfaceCard>
        <SurfaceCard style={styles.statCard}>
          <Ionicons name="reload" size={28} color={palette.info} />
          <Text style={styles.statValue}>{totalPinsCollected}</Text>
          <Text style={styles.statLabel}>Pin đã thu</Text>
        </SurfaceCard>
      </View>

      <SectionHeader
        title="Lịch sử thu gom"
        actionLabel="Xem tất cả"
        onAction={() => navigation.navigate('CollectionHistory')}
      />
      {collectionHistory.slice(0, 5).map((item) => (
        <SurfaceCard key={item._id} style={styles.listItem}>
          <View style={styles.listRow}>
            <Ionicons
              name={item.method === 'manual' ? 'hand-left-outline' : item.method === 'scan' ? 'qr-code-outline' : 'flash-outline'}
              size={22}
              color={palette.primary}
            />
            <View style={{ flex: 1 }}>
              <Text style={styles.listTitle}>
                {item.method === 'manual'
                  ? 'Thu gom thủ công'
                  : item.method === 'scan'
                  ? 'Quét QR'
                  : 'Tự động'}
              </Text>
              <Text style={styles.listMeta}>{format(new Date(item.createdAt), 'dd/MM/yyyy HH:mm')}</Text>
            </View>
            <Badge label={`+${item.totalPoints || 0}`} tone="success" />
          </View>
        </SurfaceCard>
      ))}
      {collectionHistory.length === 0 && <EmptyState icon="reload-outline" title="Chưa có lịch sử thu gom" />}

      <SectionHeader title="Lịch sử đổi voucher" />
      {exchangeHistory.slice(0, 5).map((item) => (
        <SurfaceCard key={item._id || item.id} style={styles.listItem}>
          <View style={styles.listRow}>
            <Ionicons name="gift" size={22} color={palette.warning} />
            <View style={{ flex: 1 }}>
              <Text style={styles.listTitle}>{item.voucherName || 'Voucher'}</Text>
              <Text style={styles.listMeta}>{format(new Date(item.createdAt), 'dd/MM/yyyy HH:mm')}</Text>
            </View>
            <Badge label={`-${item.pointsUsed || 0}`} tone="warning" />
          </View>
        </SurfaceCard>
      ))}
      {exchangeHistory.length === 0 && <EmptyState icon="gift-outline" title="Chưa có lịch sử đổi voucher" />}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: palette.background },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  hero: { marginBottom: spacing.lg },
  title: { ...typography.title },
  subtitle: { ...typography.subtitle, marginTop: 4 },
  pointsRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: spacing.sm },
  points: { fontSize: 20, fontWeight: '700', color: '#ffc107' },
  heroActions: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.sm },
  link: { color: palette.primary, fontWeight: '700' },
  statsRow: { flexDirection: 'row', gap: spacing.md, marginBottom: spacing.lg },
  statCard: { flex: 1, alignItems: 'center', gap: 6 },
  statValue: { fontSize: 20, fontWeight: '700', color: palette.text },
  statLabel: { ...typography.caption },
  listItem: { marginBottom: spacing.md },
  listRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  listTitle: { ...typography.body, fontWeight: '700' },
  listMeta: { ...typography.caption },
});

export default DashboardScreen;
