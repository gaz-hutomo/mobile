import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, Alert, Image } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { formatCurrency, api } from '../src/api/client';
import { globalStore } from '../src/store';

export default function CheckoutScreen() {
  const {
    roomId, hotelId, hotelName, roomName, price, checkIn, checkOut, guests, hotelImage,
  } = useLocalSearchParams();

  const [name, setName] = useState(globalStore.userName || '');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [roomCount, setRoomCount] = useState(1);

  useEffect(() => {
    const loadProfile = async () => {
      if (globalStore.userId) {
        try {
          const profile = await api.getUserProfile(globalStore.userId);
          setName(profile.name || globalStore.userName);
          setEmail(profile.email || '');
          setPhone(profile.phone || '');
        } catch {
          // use defaults
        }
      }
    };
    loadProfile();
  }, []);

  const numPrice = Number(Array.isArray(price) ? price[0] : price) || 0;
  const checkInStr = Array.isArray(checkIn) ? checkIn[0] : (checkIn || new Date().toISOString());
  const checkOutStr = Array.isArray(checkOut) ? checkOut[0] : (checkOut || new Date(Date.now() + 86400000).toISOString());

  const d1 = new Date(checkInStr);
  const d2 = new Date(checkOutStr);
  const nights = Math.max(1, Math.ceil(Math.abs(d2.getTime() - d1.getTime()) / (1000 * 60 * 60 * 24)));

  const roomTotal = numPrice * nights * roomCount;
  const resortFee = 50000 * roomCount;
  const taxes = (roomTotal + resortFee) * 0.11;
  const total = roomTotal + resortFee + taxes;

  const formatDate = (dateStr: string) =>
    new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

  const handleContinue = () => {
    if (!name.trim() || !email.trim() || !phone.trim()) {
      Alert.alert('Incomplete Form', 'Please fill in all guest details.');
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      Alert.alert('Error', 'Please enter a valid email address');
      return;
    }
    if (phone.length < 10) {
      Alert.alert('Error', 'Phone number must be at least 10 digits');
      return;
    }

    router.push({
      pathname: '/payment',
      params: {
        roomId: String(roomId),
        hotelId: String(hotelId),
        hotelName: String(hotelName || ''),
        roomName: String(roomName || ''),
        checkIn: checkInStr.split('T')[0],
        checkOut: checkOutStr.split('T')[0],
        guestName: name.trim(),
        guestEmail: email.trim(),
        guestPhone: phone.trim(),
        totalPrice: String(total),
        roomCount: String(roomCount),
        nights: String(nights),
      },
    });
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={18} color="#43a08d" />
        </TouchableOpacity>
        <View>
          <Text style={styles.headerTitle}>Booking Form</Text>
          <Text style={styles.headerSubtitle}>Review your booking</Text>
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        <View style={styles.guestSection}>
          <View style={styles.sectionHeader}>
            <Ionicons name="person-outline" size={16} color="#43a08d" />
            <Text style={styles.sectionTitle}>Guest Details</Text>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>FULL NAME</Text>
            <TextInput style={styles.input} value={name} onChangeText={setName} placeholder="Guest name" />
          </View>
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>EMAIL ADDRESS</Text>
            <TextInput style={styles.input} value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" placeholder="you@example.com" />
          </View>
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>PHONE NUMBER</Text>
            <TextInput style={styles.input} value={phone} onChangeText={setPhone} keyboardType="phone-pad" placeholder="081234567890" />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>CHECK-IN DATE</Text>
            <View style={styles.dateBox}>
              <Ionicons name="calendar-outline" size={16} color="#43a08d" />
              <Text style={styles.dateText}>{formatDate(checkInStr)}</Text>
            </View>
          </View>
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>CHECK-OUT DATE</Text>
            <View style={styles.dateBox}>
              <Ionicons name="calendar-outline" size={16} color="#43a08d" />
              <Text style={styles.dateText}>{formatDate(checkOutStr)}</Text>
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>NUMBER OF ROOMS</Text>
            <View style={styles.stepperRow}>
              <TouchableOpacity style={styles.stepBtn} onPress={() => setRoomCount(Math.max(1, roomCount - 1))}>
                <Ionicons name="remove" size={16} color="#43a08d" />
              </TouchableOpacity>
              <Text style={styles.stepValue}>{roomCount} Room{roomCount > 1 ? 's' : ''}</Text>
              <TouchableOpacity style={[styles.stepBtn, styles.stepBtnDark]} onPress={() => setRoomCount(roomCount + 1)}>
                <Ionicons name="add" size={16} color="#fff" />
              </TouchableOpacity>
            </View>
          </View>
        </View>

        <View style={styles.summaryCard}>
          <Text style={styles.summaryTitle}>Booking Summary</Text>
          <View style={styles.hotelPreview}>
            <Image
              source={{ uri: String(hotelImage || 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=200') }}
              style={styles.previewImg}
            />
            <View style={styles.previewContent}>
              <Text style={styles.previewName}>{hotelName}</Text>
              <Text style={styles.previewRoom}>{roomName}</Text>
              <Text style={styles.previewIconText}>{nights} nights · {guests || 2} guests</Text>
            </View>
          </View>

          <View style={styles.priceRow}>
            <Text style={styles.priceLabel}>Room ({nights} nights × {roomCount} × {formatCurrency(numPrice)})</Text>
            <Text style={styles.priceValue}>{formatCurrency(roomTotal)}</Text>
          </View>
          <View style={styles.priceRow}>
            <Text style={styles.priceLabel}>Resort fee</Text>
            <Text style={styles.priceValue}>{formatCurrency(resortFee)}</Text>
          </View>
          <View style={styles.priceRow}>
            <Text style={styles.priceLabel}>Taxes & fees (11%)</Text>
            <Text style={styles.priceValue}>{formatCurrency(taxes)}</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.priceRowTotal}>
            <Text style={styles.totalLabel}>Total</Text>
            <Text style={styles.totalValue}>{formatCurrency(total)}</Text>
          </View>
        </View>
        <View style={{ height: 120 }} />
      </ScrollView>

      <View style={styles.bottomBar}>
        <View style={styles.bottomRow}>
          <View>
            <Text style={styles.bottomLabel}>Total to pay</Text>
            <Text style={styles.bottomTotal}>{formatCurrency(total)}</Text>
          </View>
        </View>
        <TouchableOpacity style={styles.continueBtn} onPress={handleContinue}>
          <Text style={styles.continueText}>Continue to Payment</Text>
          <Ionicons name="arrow-forward" size={16} color="#fff" />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fbfc' },
  header: { paddingTop: 50, paddingHorizontal: 25, paddingBottom: 20, backgroundColor: '#fff', flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  backBtn: { width: 36, height: 36, borderRadius: 12, backgroundColor: '#e8f4f1', justifyContent: 'center', alignItems: 'center', marginRight: 15 },
  headerTitle: { fontSize: 18, fontWeight: 'bold', color: '#111' },
  headerSubtitle: { fontSize: 12, color: '#888', marginTop: 2 },
  scrollContent: { padding: 20 },
  guestSection: { marginBottom: 25 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 15 },
  sectionTitle: { fontSize: 15, fontWeight: 'bold', color: '#111', marginLeft: 8 },
  inputGroup: { marginBottom: 15 },
  inputLabel: { fontSize: 10, fontWeight: 'bold', color: '#111', marginBottom: 8, letterSpacing: 0.5 },
  input: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#eaeaea', borderRadius: 12, padding: 15, fontSize: 14, color: '#333' },
  dateBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderWidth: 1, borderColor: '#eaeaea', borderRadius: 12, padding: 15, gap: 8 },
  dateText: { fontSize: 14, fontWeight: '600', color: '#111' },
  stepperRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderWidth: 1, borderColor: '#eaeaea', borderRadius: 12, padding: 12 },
  stepBtn: { width: 32, height: 32, borderRadius: 10, backgroundColor: '#e8f4f1', justifyContent: 'center', alignItems: 'center' },
  stepBtnDark: { backgroundColor: '#43a08d' },
  stepValue: { flex: 1, textAlign: 'center', fontSize: 14, fontWeight: 'bold', color: '#111' },
  summaryCard: { backgroundColor: '#fff', borderRadius: 24, padding: 20, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 10, elevation: 3 },
  summaryTitle: { fontSize: 16, fontWeight: 'bold', color: '#111', marginBottom: 15 },
  hotelPreview: { flexDirection: 'row', backgroundColor: '#f9fbfc', padding: 10, borderRadius: 16, marginBottom: 20 },
  previewImg: { width: 60, height: 60, borderRadius: 10 },
  previewContent: { flex: 1, paddingLeft: 12, justifyContent: 'center' },
  previewName: { fontSize: 14, fontWeight: 'bold', color: '#111', marginBottom: 2 },
  previewRoom: { fontSize: 11, color: '#666', marginBottom: 4 },
  previewIconText: { fontSize: 10, color: '#888' },
  priceRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  priceLabel: { fontSize: 13, color: '#666', flex: 1, marginRight: 8 },
  priceValue: { fontSize: 13, fontWeight: 'bold', color: '#111' },
  divider: { height: 1, backgroundColor: '#f0f0f0', marginVertical: 15 },
  priceRowTotal: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  totalLabel: { fontSize: 16, fontWeight: 'bold', color: '#111' },
  totalValue: { fontSize: 18, fontWeight: '900', color: '#43a08d' },
  bottomBar: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: '#fff', paddingHorizontal: 25, paddingTop: 20, paddingBottom: 35, borderTopWidth: 1, borderTopColor: '#f0f0f0' },
  bottomRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 },
  bottomLabel: { fontSize: 11, color: '#888', marginBottom: 2 },
  bottomTotal: { fontSize: 22, fontWeight: '900', color: '#43a08d' },
  continueBtn: { backgroundColor: '#43a08d', flexDirection: 'row', justifyContent: 'center', alignItems: 'center', height: 55, borderRadius: 30 },
  continueText: { color: '#fff', fontSize: 16, fontWeight: 'bold', marginRight: 6 },
});
