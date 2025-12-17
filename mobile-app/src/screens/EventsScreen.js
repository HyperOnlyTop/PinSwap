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

const EventsScreen = () => {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadEvents();
  }, []);

  const loadEvents = async () => {
    try {
      setLoading(true);
      const response = await axiosInstance.get('/api/events');
      if (response.data) {
        // backend returns { items, total, page, limit }
        const payload = response.data;
        const items = Array.isArray(payload) ? payload : (payload.items || payload.events || payload);
        setEvents(items || []);
      }
    } catch (error) {
      console.error('Load events error:', error);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadEvents();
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
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      <SectionHeader title="Sự kiện" subtitle="Tham gia để nhận thưởng" />

      {events.length === 0 ? (
        <EmptyState icon="calendar-outline" title="Chưa có sự kiện" />
      ) : (
        events.map((event) => (
          <SurfaceCard key={event._id || event.id} style={styles.card}>
            <View style={styles.rowBetween}>
              <Text style={styles.title}>{event.title}</Text>
              <Badge label="Sự kiện" tone="info" />
            </View>
            <View style={styles.infoRow}>
              <Ionicons name="time-outline" size={16} color={palette.subtext} />
              <Text style={styles.meta}>
                {(() => {
                  const raw = event.startDate || event.date || event.start || event.startsAt;
                  const dt = new Date(raw);
                  return isNaN(dt.getTime()) ? '' : format(dt, 'dd/MM/yyyy HH:mm');
                })()}
              </Text>
            </View>
            {event.location ? (
              <View style={styles.infoRow}>
                <Ionicons name="location" size={16} color={palette.subtext} />
                <Text style={styles.meta}>{event.location}</Text>
              </View>
            ) : null}
            {event.description ? (
              <Text style={styles.description} numberOfLines={3}>
                {event.description}
              </Text>
            ) : null}
          </SurfaceCard>
        ))
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: palette.background },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  card: { marginBottom: spacing.md },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.sm },
  title: { ...typography.body, fontWeight: '700', fontSize: 18 },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: spacing.xs },
  meta: { ...typography.caption },
  description: { ...typography.body, marginTop: spacing.xs, color: palette.subtext },
});

export default EventsScreen;
