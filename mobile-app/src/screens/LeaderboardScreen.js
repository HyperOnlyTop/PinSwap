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
import { Ionicons } from '@expo/vector-icons';
import SurfaceCard from '../components/SurfaceCard';
import SectionHeader from '../components/SectionHeader';
import EmptyState from '../components/EmptyState';
import Badge from '../components/Badge';
import { palette, spacing, typography } from '../theme';

const LeaderboardScreen = () => {
  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadLeaderboard();
  }, []);

  const loadLeaderboard = async () => {
    try {
      setLoading(true);
      const response = await axiosInstance.get('/api/leaderboard');
      if (response.data) {
        const resp = response.data;
        let data = [];
        if (Array.isArray(resp)) data = resp;
        else if (Array.isArray(resp.byPoints)) data = resp.byPoints;
        else if (Array.isArray(resp.byPins)) data = resp.byPins;
        else if (Array.isArray(resp.leaderboard)) data = resp.leaderboard;
        else if (Array.isArray(resp.items)) data = resp.items;
        setLeaderboard(data);
      } else {
        setLeaderboard([]);
      }
    } catch (error) {
      console.warn('Load leaderboard error:', error);
      setLeaderboard([]);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadLeaderboard();
    setRefreshing(false);
  };

  const getRankIcon = (index) => {
    if (index === 0) return { name: 'trophy', color: '#FFD700' };
    if (index === 1) return { name: 'trophy', color: '#C0C0C0' };
    if (index === 2) return { name: 'trophy', color: '#CD7F32' };
    return { name: 'medal-outline', color: palette.subtext };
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
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      <SectionHeader title="Bảng xếp hạng" subtitle="Top người thu gom nhiều điểm" />

      {leaderboard.length === 0 ? (
        <EmptyState icon="trophy-outline" title="Chưa có dữ liệu" />
      ) : (
        leaderboard.map((user, index) => {
          const rankIcon = getRankIcon(index);
          return (
            <SurfaceCard key={user._id || user.id} style={styles.item}>
              <View style={styles.rankContainer}>
                {index < 3 ? (
                  <Ionicons name={rankIcon.name} size={32} color={rankIcon.color} />
                ) : (
                  <Text style={styles.rankNumber}>{index + 1}</Text>
                )}
              </View>
              <View style={styles.userInfo}>
                <Text style={styles.userName}>{user.name || 'Người dùng'}</Text>
                <View style={styles.pointsContainer}>
                  <Ionicons name="star" size={16} color="#ffc107" />
                  <Text style={styles.points}>{user.points || 0} điểm</Text>
                </View>
              </View>
              {index < 3 && <Badge label="Top" tone="primary" />}
            </SurfaceCard>
          );
        })
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: palette.background },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  item: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.md, gap: spacing.md },
  rankContainer: { width: 48, alignItems: 'center', justifyContent: 'center' },
  rankNumber: { fontSize: 20, fontWeight: '700', color: palette.subtext },
  userInfo: { flex: 1 },
  userName: { ...typography.body, fontWeight: '700' },
  pointsContainer: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
  points: { ...typography.caption, fontWeight: '700', color: palette.subtext },
});

export default LeaderboardScreen;
