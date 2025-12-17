import React, { useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useAuth } from '../contexts/AuthContext';
import { useVoucher } from '../contexts/VoucherContext';
import Toast from 'react-native-toast-message';
import { Ionicons } from '@expo/vector-icons';
import SurfaceCard from '../components/SurfaceCard';
import SectionHeader from '../components/SectionHeader';
import PrimaryButton from '../components/PrimaryButton';
import Badge from '../components/Badge';
import EmptyState from '../components/EmptyState';
import { palette, spacing, radius, typography } from '../theme';
// temporarily avoid moti animations to prevent runtime errors in some environments
import { View as RNView } from 'react-native';
import { MotiView } from 'moti';

const VoucherExchangeScreen = () => {
  const { user, fetchMe } = useAuth();
  const { vouchers, loading, exchangeVoucher, loadVouchers } = useVoucher();

  useEffect(() => {
    loadVouchers();
  }, []);

  const handleExchange = async (voucher) => {
    if (!user) {
      Toast.show({
        type: 'error',
        text1: 'Lỗi',
        text2: 'Vui lòng đăng nhập',
      });
      return;
    }

    if ((user.points || 0) < voucher.points) {
      Toast.show({
        type: 'error',
        text1: 'Lỗi',
        text2: 'Bạn không đủ điểm để đổi voucher này',
      });
      return;
    }

    if (voucher.available <= 0) {
      Toast.show({
        type: 'error',
        text1: 'Lỗi',
        text2: 'Voucher đã hết',
      });
      return;
    }

    Alert.alert(
      'Xác nhận đổi voucher',
      `Bạn có chắc chắn muốn đổi voucher "${voucher.title}" với ${voucher.points} điểm?`,
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Xác nhận',
          onPress: async () => {
            const result = await exchangeVoucher(voucher.id);
            if (result.success) {
              Toast.show({
                type: 'success',
                text1: 'Thành công',
                text2: `Đổi voucher thành công! Mã: ${result.code}`,
              });
              await fetchMe();
              Alert.alert('Thành công', `Mã voucher của bạn: ${result.code}`);
            } else {
              Toast.show({
                type: 'error',
                text1: 'Lỗi',
                text2: result.error || 'Đổi voucher thất bại',
              });
            }
          },
        },
      ]
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#28a745" />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: spacing.lg }}>
      <SurfaceCard style={styles.headerCard}>
        <View>
          <Text style={styles.title}>Đổi voucher</Text>
          <Text style={styles.subtitle}>Dùng điểm tích lũy để đổi quà</Text>
        </View>
        <View style={styles.pointsContainer}>
          <Ionicons name="star" size={20} color="#ffc107" />
          <Text style={styles.points}>{user?.points || 0} điểm</Text>
        </View>
      </SurfaceCard>

      {vouchers.length === 0 ? (
        <EmptyState icon="gift-outline" title="Chưa có voucher" subtitle="Vui lòng quay lại sau" />
      ) : (
        vouchers.map((voucher, idx) => {
          const disabled = (user?.points || 0) < voucher.points || voucher.available <= 0;
          return (
            <MotiView
              key={voucher.id}
              from={{ opacity: 0, translateY: 12 }}
              animate={{ opacity: 1, translateY: 0 }}
              transition={{ delay: idx * 80, type: 'timing' }}
            >
              <SurfaceCard style={styles.voucherCard}>
                <View style={styles.voucherHeader}>
                  <Text style={styles.voucherTitle}>{voucher.title}</Text>
                  <Badge label={`${voucher.points} điểm`} tone="warning" />
                </View>
                {voucher.description ? (
                  <Text style={styles.voucherDescription} numberOfLines={2}>
                    {voucher.description}
                  </Text>
                ) : null}
                {voucher.business ? (
                  <Text style={styles.voucherBusiness}>{voucher.business}</Text>
                ) : null}

                <View style={styles.voucherFooter}>
                  <View style={styles.infoRow}>
                    <Ionicons name="albums-outline" size={18} color={palette.subtext} />
                    <Text style={styles.metaText}>
                      {voucher.available > 0 ? `Còn ${voucher.available}` : 'Đã hết'}
                    </Text>
                  </View>
                  <PrimaryButton
                    title="Đổi ngay"
                    onPress={() => handleExchange(voucher)}
                    disabled={disabled}
                  />
                </View>
              </SurfaceCard>
            </MotiView>
          );
        })
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: palette.background },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  headerCard: { marginBottom: spacing.lg, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { ...typography.title },
  subtitle: { ...typography.subtitle, marginTop: spacing.xs },
  pointsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#fff3cd',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: 20,
  },
  points: { fontWeight: '700', color: '#856404' },
  voucherCard: { marginBottom: spacing.md },
  voucherHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.xs },
  voucherTitle: { ...typography.body, fontWeight: '700', fontSize: 18 },
  voucherDescription: { ...typography.caption, marginTop: spacing.xs },
  voucherBusiness: { ...typography.caption, marginTop: spacing.xs, color: palette.subtext },
  voucherFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: spacing.md, gap: spacing.md },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  metaText: { ...typography.caption },
});

export default VoucherExchangeScreen;
