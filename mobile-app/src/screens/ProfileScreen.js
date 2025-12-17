import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useAuth } from '../contexts/AuthContext';
import Toast from 'react-native-toast-message';
import { Ionicons } from '@expo/vector-icons';
import SurfaceCard from '../components/SurfaceCard';
import SectionHeader from '../components/SectionHeader';
import { palette, spacing, typography } from '../theme';

const ProfileScreen = ({ navigation }) => {
  const { user, logout, saveProfile, changePassword } = useAuth();
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
  });
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [showPasswordForm, setShowPasswordForm] = useState(false);

  const handleSave = async () => {
    setLoading(true);
    try {
      const result = await saveProfile(formData);
      if (result.success) {
        Toast.show({ type: 'success', text1: 'Thành công', text2: 'Cập nhật thông tin thành công!' });
        setEditing(false);
      } else {
        Toast.show({ type: 'error', text1: 'Lỗi', text2: result.error || 'Cập nhật thất bại' });
      }
    } catch (error) {
      Toast.show({ type: 'error', text1: 'Lỗi', text2: 'Có lỗi xảy ra' });
    } finally {
      setLoading(false);
    }
  };

  const handleChangePassword = async () => {
    if (!passwordData.currentPassword || !passwordData.newPassword) {
      return Toast.show({ type: 'error', text1: 'Lỗi', text2: 'Vui lòng điền đầy đủ thông tin' });
    }
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      return Toast.show({ type: 'error', text1: 'Lỗi', text2: 'Mật khẩu xác nhận không khớp' });
    }
    if (passwordData.newPassword.length < 6) {
      return Toast.show({ type: 'error', text1: 'Lỗi', text2: 'Mật khẩu phải có ít nhất 6 ký tự' });
    }
    setLoading(true);
    try {
      const result = await changePassword(passwordData.currentPassword, passwordData.newPassword);
      if (result.success) {
        Toast.show({ type: 'success', text1: 'Thành công', text2: 'Đổi mật khẩu thành công!' });
        setShowPasswordForm(false);
        setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
      } else {
        Toast.show({ type: 'error', text1: 'Lỗi', text2: result.error || 'Đổi mật khẩu thất bại' });
      }
    } catch (error) {
      Toast.show({ type: 'error', text1: 'Lỗi', text2: 'Có lỗi xảy ra' });
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    Alert.alert('Đăng xuất', 'Bạn có chắc chắn muốn đăng xuất?', [
      { text: 'Hủy', style: 'cancel' },
      { text: 'Đăng xuất', style: 'destructive', onPress: async () => await logout() },
    ]);
  };

  const menuItems = [
    { icon: 'person-outline', title: 'Thông tin cá nhân', onPress: () => setEditing(true) },
    { icon: 'lock-closed-outline', title: 'Đổi mật khẩu', onPress: () => setShowPasswordForm(true) },
    { icon: 'trophy-outline', title: 'Bảng xếp hạng', onPress: () => navigation.navigate('Leaderboard') },
    { icon: 'map-outline', title: 'Bản đồ', onPress: () => navigation.navigate('Map') },
    { icon: 'newspaper-outline', title: 'Tin tức', onPress: () => navigation.navigate('News') },
    { icon: 'calendar-outline', title: 'Sự kiện', onPress: () => navigation.navigate('Events') },
  ];

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: spacing.lg }}>
      <SurfaceCard style={styles.headerCard}>
        <View style={styles.avatarContainer}>
          <Ionicons name="person" size={64} color={palette.primary} />
        </View>
        <Text style={styles.name}>{user?.name || 'Người dùng'}</Text>
        <Text style={styles.email}>{user?.email || ''}</Text>
        <View style={styles.pointsBadge}>
          <Ionicons name="star" size={20} color="#ffc107" />
          <Text style={styles.points}>{user?.points || 0} điểm</Text>
        </View>
      </SurfaceCard>

      {editing ? (
        <SurfaceCard style={styles.editForm}>
          <SectionHeader title="Chỉnh sửa thông tin" />
          <View style={styles.inputContainer}>
            <Text style={styles.label}>Họ và tên</Text>
            <TextInput
              style={styles.input}
              value={formData.name}
              onChangeText={(text) => setFormData({ ...formData, name: text })}
            />
          </View>
          <View style={styles.inputContainer}>
            <Text style={styles.label}>Email</Text>
            <TextInput style={[styles.input, styles.inputDisabled]} value={formData.email} editable={false} />
          </View>
          <View style={styles.inputContainer}>
            <Text style={styles.label}>Số điện thoại</Text>
            <TextInput
              style={styles.input}
              value={formData.phone}
              onChangeText={(text) => setFormData({ ...formData, phone: text })}
              keyboardType="phone-pad"
            />
          </View>
          <View style={styles.formButtons}>
            <TouchableOpacity
              style={[styles.button, styles.cancelButton]}
              onPress={() => {
                setEditing(false);
                setFormData({ name: user?.name || '', email: user?.email || '', phone: user?.phone || '' });
              }}
            >
              <Text style={styles.cancelButtonText}>Hủy</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.button, styles.saveButton]} onPress={handleSave} disabled={loading}>
              {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveButtonText}>Lưu</Text>}
            </TouchableOpacity>
          </View>
        </SurfaceCard>
      ) : showPasswordForm ? (
        <SurfaceCard style={styles.editForm}>
          <SectionHeader title="Đổi mật khẩu" />
          <View style={styles.inputContainer}>
            <Text style={styles.label}>Mật khẩu hiện tại</Text>
            <TextInput
              style={styles.input}
              value={passwordData.currentPassword}
              onChangeText={(text) => setPasswordData({ ...passwordData, currentPassword: text })}
              secureTextEntry
            />
          </View>
          <View style={styles.inputContainer}>
            <Text style={styles.label}>Mật khẩu mới</Text>
            <TextInput
              style={styles.input}
              value={passwordData.newPassword}
              onChangeText={(text) => setPasswordData({ ...passwordData, newPassword: text })}
              secureTextEntry
            />
          </View>
          <View style={styles.inputContainer}>
            <Text style={styles.label}>Xác nhận mật khẩu</Text>
            <TextInput
              style={styles.input}
              value={passwordData.confirmPassword}
              onChangeText={(text) => setPasswordData({ ...passwordData, confirmPassword: text })}
              secureTextEntry
            />
          </View>
          <View style={styles.formButtons}>
            <TouchableOpacity
              style={[styles.button, styles.cancelButton]}
              onPress={() => {
                setShowPasswordForm(false);
                setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
              }}
            >
              <Text style={styles.cancelButtonText}>Hủy</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.button, styles.saveButton]} onPress={handleChangePassword} disabled={loading}>
              {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveButtonText}>Đổi mật khẩu</Text>}
            </TouchableOpacity>
          </View>
        </SurfaceCard>
      ) : (
        <SurfaceCard style={styles.menu}>
          {menuItems.map((item, index) => (
            <TouchableOpacity key={index} style={styles.menuItem} onPress={item.onPress}>
              <Ionicons name={item.icon} size={22} color={palette.primary} />
              <Text style={styles.menuItemText}>{item.title}</Text>
              <Ionicons name="chevron-forward" size={18} color={palette.subtext} />
            </TouchableOpacity>
          ))}
          <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
            <Ionicons name="log-out-outline" size={22} color="#dc3545" />
            <Text style={styles.logoutButtonText}>Đăng xuất</Text>
          </TouchableOpacity>
        </SurfaceCard>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: palette.background },
  headerCard: { alignItems: 'center', gap: spacing.xs, marginBottom: spacing.lg },
  avatarContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: `${palette.primary}12`,
    justifyContent: 'center',
    alignItems: 'center',
  },
  name: { ...typography.title, fontSize: 22 },
  email: { ...typography.caption },
  pointsBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#fff3cd',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: 20,
  },
  points: { fontWeight: '700', color: '#856404' },
  editForm: { marginBottom: spacing.md },
  inputContainer: { marginBottom: spacing.md },
  label: { ...typography.caption, fontWeight: '700', marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderColor: palette.border,
    borderRadius: 10,
    padding: spacing.md,
    backgroundColor: palette.surface,
    fontSize: 16,
  },
  inputDisabled: { backgroundColor: '#f0f0f0', color: palette.subtext },
  formButtons: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.sm },
  button: { flex: 1, padding: spacing.md, borderRadius: 10, alignItems: 'center' },
  cancelButton: { backgroundColor: '#f0f0f0' },
  cancelButtonText: { color: palette.subtext, fontWeight: '700' },
  saveButton: { backgroundColor: palette.primary },
  saveButtonText: { color: '#fff', fontWeight: '700' },
  menu: { gap: 0 },
  menuItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.md, gap: spacing.md },
  menuItemText: { flex: 1, ...typography.body },
  logoutButton: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginTop: spacing.sm },
  logoutButtonText: { color: '#dc3545', fontWeight: '700' },
});

export default ProfileScreen;
