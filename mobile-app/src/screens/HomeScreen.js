import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';
import SurfaceCard from '../components/SurfaceCard';
import SectionHeader from '../components/SectionHeader';
import PrimaryButton from '../components/PrimaryButton';
import { palette, spacing, radius, typography } from '../theme';

const HomeScreen = ({ navigation }) => {
  const { user } = useAuth();

  const quickActions = [
    { title: 'Thu gom pin', icon: 'reload', color: palette.primary, onPress: () => navigation.navigate('Collection') },
    { title: 'Đổi voucher', icon: 'gift', color: '#ffc107', onPress: () => navigation.navigate('Vouchers') },
    { title: 'Bảng xếp hạng', icon: 'trophy', color: palette.info, onPress: () => navigation.navigate('Leaderboard') },
    { title: 'Bản đồ', icon: 'map', color: palette.danger, onPress: () => navigation.navigate('Map') },
    { title: 'Gửi yêu cầu', icon: 'document-text', color: palette.accent, onPress: () => navigation.navigate('PublicForms') },
    { title: 'Phản hồi', icon: 'chatbubbles', color: palette.warning, onPress: () => navigation.navigate('Feedback') },
  ];

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: spacing.lg }}>
      <SurfaceCard style={styles.hero}>
        <View style={{ flex: 1 }}>
          <Text style={styles.greeting}>Xin chào, {user?.name || 'Người dùng'}!</Text>
          <Text style={styles.subtitle}>Cùng thu gom pin, đổi điểm và bảo vệ môi trường.</Text>
          <View style={styles.pointsRow}>
            <Ionicons name="star" size={24} color="#ffc107" />
            <Text style={styles.points}>{user?.points || 0} điểm</Text>
          </View>
          <View style={styles.heroActions}>
            <PrimaryButton title="Thu gom ngay" onPress={() => navigation.navigate('Collection')} />
            <TouchableOpacity onPress={() => navigation.navigate('Dashboard')}>
              <Text style={styles.secondaryBtn}>Xem dashboard</Text>
            </TouchableOpacity>
          </View>
        </View>
        <Ionicons name="leaf" size={52} color={palette.primary} />
      </SurfaceCard>

      <SectionHeader title="Thao tác nhanh" subtitle="Các bước thường dùng" />
      <View style={styles.quickGrid}>
        {quickActions.map((action) => (
          <TouchableOpacity key={action.title} style={[styles.actionCard, { borderColor: action.color }]} onPress={action.onPress}>
            <View style={[styles.iconWrap, { backgroundColor: `${action.color}15` }]}>
              <Ionicons name={action.icon} size={26} color={action.color} />
            </View>
            <Text style={styles.actionTitle}>{action.title}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <SectionHeader
        title="Tin tức"
        actionLabel="Xem tất cả"
        onAction={() => navigation.navigate('News')}
      />
      <SurfaceCard style={styles.rowCard}>
        <View style={styles.rowCardLeft}>
          <Ionicons name="newspaper" size={28} color={palette.primary} />
          <View>
            <Text style={styles.rowTitle}>Tin tức mới</Text>
            <Text style={styles.rowSubtitle}>Cập nhật hoạt động và ưu đãi</Text>
          </View>
        </View>
        <Ionicons name="chevron-forward" size={20} color={palette.subtext} />
      </SurfaceCard>

      <SectionHeader
        title="Sự kiện"
        actionLabel="Xem tất cả"
        onAction={() => navigation.navigate('Events')}
      />
      <SurfaceCard style={styles.rowCard}>
        <View style={styles.rowCardLeft}>
          <Ionicons name="calendar" size={28} color={palette.info} />
          <View>
            <Text style={styles.rowTitle}>Sự kiện sắp tới</Text>
            <Text style={styles.rowSubtitle}>Tham gia, nhận điểm thưởng</Text>
          </View>
        </View>
        <Ionicons name="chevron-forward" size={20} color={palette.subtext} />
      </SurfaceCard>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: palette.background },
  hero: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.lg },
  greeting: { ...typography.title, marginBottom: spacing.xs },
  subtitle: { ...typography.subtitle, marginBottom: spacing.sm },
  pointsRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: spacing.sm },
  points: { fontSize: 20, fontWeight: '700', color: '#ffc107' },
  heroActions: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginTop: spacing.sm },
  secondaryBtn: { color: palette.primary, fontWeight: '700' },
  quickGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md, marginBottom: spacing.lg },
  actionCard: {
    width: '47%',
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md,
    backgroundColor: palette.surface,
  },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  actionTitle: { fontWeight: '700', color: palette.text },
  rowCard: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.md },
  rowCardLeft: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  rowTitle: { ...typography.body, fontWeight: '700' },
  rowSubtitle: { ...typography.caption },
});

export default HomeScreen;
