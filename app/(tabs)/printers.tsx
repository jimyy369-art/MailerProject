import { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Linking,
  Platform,
  ActivityIndicator,
  TextInput,
  Alert,
} from 'react-native';
import { Colors, Typography, Spacing, BORDER_RADIUS, SHADOWS } from '@/constants/theme';
import {
  MapPin,
  Phone,
  Globe,
  Star,
  Navigation,
  Search,
  Printer,
  Mail,
  Clock,
  Check,
  AlertCircle,
} from 'lucide-react-native';

interface PrinterLocation {
  id: string;
  name: string;
  type: 'printer' | 'mailing-house';
  address: string;
  city: string;
  state: string;
  zip: string;
  phone: string;
  website: string;
  rating: number;
  distance: number;
  services: string[];
  hours: string;
  lat: number;
  lng: number;
}

// Mock printer data — in production this would come from a real API
const MOCK_PRINTERS: PrinterLocation[] = [
  { id: 'p1', name: 'Premier Print Solutions', type: 'printer', address: '123 Industrial Blvd', city: 'Springfield', state: 'ST', zip: '12345', phone: '(555) 100-2000', website: 'premierprint.example.com', rating: 4.8, distance: 1.2, services: ['Digital Printing', 'Large Format', 'Direct Mail', 'Variable Data'], hours: 'Mon-Fri 8AM-6PM', lat: 40.1, lng: -74.1 },
  { id: 'p2', name: 'QuickPress Mail House', type: 'mailing-house', address: '456 Commerce Way', city: 'Riverside', state: 'ST', zip: '12346', phone: '(555) 200-3000', website: 'quickpress.example.com', rating: 4.5, distance: 2.8, services: ['EDDM', 'Presorting', 'Inkjet Addressing', 'Tabbing'], hours: 'Mon-Sat 7AM-7PM', lat: 40.2, lng: -74.0 },
  { id: 'p3', name: 'Citywide Printing Co', type: 'printer', address: '789 Main Avenue', city: 'Lakeside', state: 'ST', zip: '12347', phone: '(555) 300-4000', website: 'citywideprint.example.com', rating: 4.6, distance: 3.5, services: ['Offset Printing', 'Digital Printing', 'Binding', 'Folding'], hours: 'Mon-Fri 9AM-5PM', lat: 40.15, lng: -74.2 },
  { id: 'p4', name: 'Express Mailing Services', type: 'mailing-house', address: '200 Oak Street', city: 'Hillcrest', state: 'ST', zip: '12348', phone: '(555) 400-5000', website: 'expressmail.example.com', rating: 4.3, distance: 4.1, services: ['EDDM', 'Bulk Mailing', 'Presorting', ' postage Discount'], hours: 'Mon-Fri 8AM-6PM, Sat 9AM-1PM', lat: 40.05, lng: -74.15 },
  { id: 'p5', name: 'Quality Press & Mail', type: 'printer', address: '350 Cedar Lane', city: 'Fairview', state: 'ST', zip: '12349', phone: '(555) 500-6000', website: 'qualitypress.example.com', rating: 4.9, distance: 5.3, services: ['Full Service Printing', 'Direct Mail', 'Variable Data', 'EDDM', 'Design Services'], hours: 'Mon-Fri 7:30AM-6PM', lat: 40.25, lng: -74.05 },
  { id: 'p6', name: 'Neighborhood Copy Center', type: 'printer', address: '50 Elm Place', city: 'Springfield', state: 'ST', zip: '12345', phone: '(555) 600-7000', website: 'neighborhoodcopy.example.com', rating: 4.1, distance: 0.8, services: ['Digital Printing', 'Color Copies', 'Small Format'], hours: 'Mon-Sat 8AM-8PM', lat: 40.12, lng: -74.08 },
  { id: 'p7', name: 'ProMail Direct', type: 'mailing-house', address: '800 Maple Drive', city: 'Westfield', state: 'ST', zip: '12350', phone: '(555) 700-8000', website: 'promail.example.com', rating: 4.7, distance: 6.2, services: ['EDDM', 'Every Door Direct Mail', 'Presorting', 'Inkjet', 'Tabbing', 'Inserting'], hours: 'Mon-Fri 6AM-8PM', lat: 40.3, lng: -74.25 },
  { id: 'p8', name: 'AllState Print & Ship', type: 'printer', address: '120 Pine Road', city: 'Eastside', state: 'ST', zip: '12351', phone: '(555) 800-9000', website: 'allstate.example.com', rating: 4.0, distance: 3.9, services: ['Printing', 'Shipping', 'Mailing', 'Copies'], hours: 'Mon-Sun 9AM-9PM', lat: 40.08, lng: -74.05 },
];

export default function PrintersScreen() {
  const [location, setLocation] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchZip, setSearchZip] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'printer' | 'mailing-house'>('all');
  const [printers] = useState<PrinterLocation[]>(MOCK_PRINTERS);

  const handleUseMyLocation = useCallback(() => {
    setLoading(true);
    setError(null);

    if (Platform.OS === 'web') {
      if (!navigator.geolocation) {
        setError('Geolocation is not supported on this device. Please enter your ZIP code instead.');
        setLoading(false);
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setLocation(`Your location (${pos.coords.latitude.toFixed(2)}, ${pos.coords.longitude.toFixed(2)})`);
          setLoading(false);
        },
        (err) => {
          setError(`Could not access location: ${err.message}. Enter your ZIP code instead.`);
          setLoading(false);
        },
        { timeout: 10000 }
      );
    } else {
      setError('Location access is not available in this preview. Please enter your ZIP code instead.');
      setLoading(false);
    }
  }, []);

  const handleSearchZip = useCallback(() => {
    if (searchZip.trim().length < 5) {
      setError('Please enter a valid 5-digit ZIP code.');
      return;
    }
    setError(null);
    setLocation(`ZIP: ${searchZip.trim()}`);
  }, [searchZip]);

  const filteredPrinters = printers
    .filter((p) => filterType === 'all' || p.type === filterType)
    .sort((a, b) => a.distance - b.distance);

  const openMaps = (printer: PrinterLocation) => {
    const query = encodeURIComponent(`${printer.address}, ${printer.city}, ${printer.state} ${printer.zip}`);
    const url = Platform.OS === 'web'
      ? `https://www.google.com/maps/search/?api=1&query=${query}`
      : `geo:${printer.lat},${printer.lng}`;
    Linking.openURL(url).catch(() => {
      Alert.alert('Error', 'Could not open maps.');
    });
  };

  const callPrinter = (phone: string) => {
    const cleanPhone = phone.replace(/[^0-9]/g, '');
    Linking.openURL(`tel:${cleanPhone}`).catch(() => {});
  };

  const openWebsite = (website: string) => {
    Linking.openURL(`https://${website}`).catch(() => {});
  };

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false} stickyHeaderIndices={[0]}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Find Printers & Mailing Houses</Text>
          <Text style={styles.headerSubtitle}>
            Locate professional printing and mailing services near you
          </Text>
        </View>

        {/* Location search */}
        <View style={styles.locationSection}>
          <View style={styles.locationCard}>
            <View style={styles.locationCardHeader}>
              <View style={styles.locationIconWrap}>
                <Navigation size={22} color={Colors.primary[600]} strokeWidth={2} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.locationCardTitle}>Set your location</Text>
                <Text style={styles.locationCardDesc}>
                  Find printers and mailing houses near your area
                </Text>
              </View>
            </View>

            {location ? (
              <View style={styles.locationSetRow}>
                <MapPin size={16} color={Colors.success[600]} strokeWidth={2} />
                <Text style={styles.locationSetText}>{location}</Text>
                <Pressable onPress={() => setLocation(null)}>
                  <Text style={styles.changeBtn}>Change</Text>
                </Pressable>
              </View>
            ) : (
              <>
                <Pressable
                  style={({ pressed }) => [styles.locationBtn, pressed && styles.btnPressed]}
                  onPress={handleUseMyLocation}
                  disabled={loading}
                >
                  {loading ? (
                    <ActivityIndicator size="small" color="#fff" />
                  ) : (
                    <>
                      <Navigation size={16} color="#fff" strokeWidth={2} />
                      <Text style={styles.locationBtnText}>Use my current location</Text>
                    </>
                  )}
                </Pressable>

                <View style={styles.zipRow}>
                  <TextInput
                    style={styles.zipInput}
                    placeholder="Enter ZIP code"
                    placeholderTextColor={Colors.neutral[400]}
                    value={searchZip}
                    onChangeText={setSearchZip}
                    keyboardType="number-pad"
                    maxLength={5}
                  />
                  <Pressable
                    style={({ pressed }) => [styles.zipBtn, pressed && styles.btnPressed]}
                    onPress={handleSearchZip}
                  >
                    <Search size={16} color="#fff" strokeWidth={2} />
                    <Text style={styles.zipBtnText}>Search</Text>
                  </Pressable>
                </View>
              </>
            )}

            {error && (
              <View style={styles.errorRow}>
                <AlertCircle size={14} color={Colors.error[500]} strokeWidth={2} />
                <Text style={styles.errorText}>{error}</Text>
              </View>
            )}
          </View>
        </View>

        {/* Filter tabs */}
        <View style={styles.filterBar}>
          <FilterPill label="All Services" active={filterType === 'all'} onPress={() => setFilterType('all')} />
          <FilterPill label="Printers" active={filterType === 'printer'} onPress={() => setFilterType('printer')} />
          <FilterPill label="Mailing Houses" active={filterType === 'mailing-house'} onPress={() => setFilterType('mailing-house')} />
        </View>

        {/* Results */}
        <View style={styles.resultsSection}>
          <Text style={styles.resultsTitle}>
            {filteredPrinters.length} {filteredPrinters.length === 1 ? 'result' : 'results'}
            {location ? ` near ${location}` : ' (showing all)'}
          </Text>

          {filteredPrinters.map((printer) => (
            <PrinterCard key={printer.id} printer={printer} onOpenMaps={openMaps} onCall={callPrinter} onWebsite={openWebsite} />
          ))}

          <View style={styles.disclaimer}>
            <AlertCircle size={14} color={Colors.neutral[400]} strokeWidth={2} />
            <Text style={styles.disclaimerText}>
              Listings are for demonstration. In production, this would show real printers from a directory API.
            </Text>
          </View>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

function FilterPill({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable
      style={({ pressed }) => [styles.filterPill, active && styles.filterPillActive, pressed && styles.btnPressed]}
      onPress={onPress}
    >
      <Text style={[styles.filterPillText, active && styles.filterPillTextActive]}>{label}</Text>
    </Pressable>
  );
}

function PrinterCard({
  printer,
  onOpenMaps,
  onCall,
  onWebsite,
}: {
  printer: PrinterLocation;
  onOpenMaps: (p: PrinterLocation) => void;
  onCall: (phone: string) => void;
  onWebsite: (site: string) => void;
}) {
  return (
    <View style={styles.printerCard}>
      <View style={styles.printerCardTop}>
        <View style={{ flex: 1 }}>
          <View style={styles.printerTypeRow}>
            <View style={[
              styles.typeBadge,
              { backgroundColor: printer.type === 'printer' ? Colors.primary[50] : Colors.secondary[50] },
            ]}>
              {printer.type === 'printer' ? (
                <Printer size={11} color={Colors.primary[600]} strokeWidth={2} />
              ) : (
                <Mail size={11} color={Colors.secondary[600]} strokeWidth={2} />
              )}
              <Text style={[
                styles.typeBadgeText,
                { color: printer.type === 'printer' ? Colors.primary[600] : Colors.secondary[600] },
              ]}>
                {printer.type === 'printer' ? 'Printer' : 'Mailing House'}
              </Text>
            </View>
            <View style={styles.ratingRow}>
              <Star size={12} color={Colors.warning[500]} strokeWidth={2} fill={Colors.warning[500]} />
              <Text style={styles.ratingText}>{printer.rating}</Text>
            </View>
          </View>
          <Text style={styles.printerName}>{printer.name}</Text>
          <Text style={styles.printerAddress}>{printer.address}, {printer.city}, {printer.state} {printer.zip}</Text>
          <View style={styles.distanceRow}>
            <MapPin size={12} color={Colors.neutral[500]} strokeWidth={2} />
            <Text style={styles.distanceText}>{printer.distance} miles away</Text>
          </View>
        </View>
      </View>

      {/* Services */}
      <View style={styles.servicesContainer}>
        {printer.services.map((service, i) => (
          <View key={i} style={styles.serviceTag}>
            <Check size={10} color={Colors.success[600]} strokeWidth={2} />
            <Text style={styles.serviceTagText}>{service}</Text>
          </View>
        ))}
      </View>

      {/* Hours */}
      <View style={styles.hoursRow}>
        <Clock size={13} color={Colors.neutral[500]} strokeWidth={2} />
        <Text style={styles.hoursText}>{printer.hours}</Text>
      </View>

      {/* Actions */}
      <View style={styles.actionsRow}>
        <Pressable style={({ pressed }) => [styles.actionBtn, pressed && styles.btnPressed]} onPress={() => onOpenMaps(printer)}>
          <Navigation size={15} color={Colors.primary[600]} strokeWidth={2} />
          <Text style={styles.actionBtnText}>Directions</Text>
        </Pressable>
        <Pressable style={({ pressed }) => [styles.actionBtn, pressed && styles.btnPressed]} onPress={() => onCall(printer.phone)}>
          <Phone size={15} color={Colors.primary[600]} strokeWidth={2} />
          <Text style={styles.actionBtnText}>Call</Text>
        </Pressable>
        <Pressable style={({ pressed }) => [styles.actionBtn, pressed && styles.btnPressed]} onPress={() => onWebsite(printer.website)}>
          <Globe size={15} color={Colors.primary[600]} strokeWidth={2} />
          <Text style={styles.actionBtnText}>Website</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.neutral[50],
  },
  header: {
    backgroundColor: Colors.neutral[0],
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.xxl + 20,
    paddingBottom: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.neutral[200],
  },
  headerTitle: {
    fontFamily: 'Inter-Bold',
    fontSize: Typography.fontSize.xxl,
    color: Colors.neutral[900],
    marginBottom: 4,
  },
  headerSubtitle: {
    fontFamily: 'Inter-Regular',
    fontSize: Typography.fontSize.sm,
    color: Colors.neutral[500],
  },
  locationSection: {
    padding: Spacing.lg,
  },
  locationCard: {
    backgroundColor: Colors.neutral[0],
    borderRadius: BORDER_RADIUS.lg,
    padding: Spacing.lg,
    ...SHADOWS.medium,
  },
  locationCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  locationIconWrap: {
    width: 44,
    height: 44,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: Colors.primary[50],
    alignItems: 'center',
    justifyContent: 'center',
  },
  locationCardTitle: {
    fontFamily: 'Inter-SemiBold',
    fontSize: Typography.fontSize.base,
    color: Colors.neutral[900],
    marginBottom: 2,
  },
  locationCardDesc: {
    fontFamily: 'Inter-Regular',
    fontSize: Typography.fontSize.sm,
    color: Colors.neutral[500],
  },
  locationBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.primary[600],
    paddingVertical: 12,
    borderRadius: BORDER_RADIUS.md,
    marginBottom: Spacing.sm,
  },
  locationBtnText: {
    fontFamily: 'Inter-SemiBold',
    fontSize: Typography.fontSize.base,
    color: '#fff',
  },
  zipRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  zipInput: {
    flex: 1,
    backgroundColor: Colors.neutral[100],
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: 12,
    fontFamily: 'Inter-Regular',
    fontSize: Typography.fontSize.base,
    color: Colors.neutral[900],
  },
  zipBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.neutral[800],
    paddingHorizontal: Spacing.md,
    paddingVertical: 12,
    borderRadius: BORDER_RADIUS.md,
  },
  zipBtnText: {
    fontFamily: 'Inter-SemiBold',
    fontSize: Typography.fontSize.sm,
    color: '#fff',
  },
  btnPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
  locationSetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.success[50],
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: 12,
  },
  locationSetText: {
    flex: 1,
    fontFamily: 'Inter-SemiBold',
    fontSize: Typography.fontSize.sm,
    color: Colors.success[700],
  },
  changeBtn: {
    fontFamily: 'Inter-SemiBold',
    fontSize: Typography.fontSize.sm,
    color: Colors.primary[600],
  },
  errorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: Spacing.sm,
    backgroundColor: Colors.error[50],
    borderRadius: BORDER_RADIUS.sm,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 8,
  },
  errorText: {
    flex: 1,
    fontFamily: 'Inter-Regular',
    fontSize: Typography.fontSize.sm,
    color: Colors.error[600],
  },
  filterBar: {
    flexDirection: 'row',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.md,
  },
  filterPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: Colors.neutral[0],
    borderWidth: 1,
    borderColor: Colors.neutral[200],
  },
  filterPillActive: {
    backgroundColor: Colors.primary[600],
    borderColor: Colors.primary[600],
  },
  filterPillText: {
    fontFamily: 'Inter-SemiBold',
    fontSize: Typography.fontSize.sm,
    color: Colors.neutral[600],
  },
  filterPillTextActive: {
    color: '#fff',
  },
  resultsSection: {
    paddingHorizontal: Spacing.lg,
  },
  resultsTitle: {
    fontFamily: 'Inter-SemiBold',
    fontSize: Typography.fontSize.base,
    color: Colors.neutral[700],
    marginBottom: Spacing.md,
  },
  printerCard: {
    backgroundColor: Colors.neutral[0],
    borderRadius: BORDER_RADIUS.lg,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
    ...SHADOWS.medium,
  },
  printerCardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: Spacing.sm,
  },
  printerTypeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  typeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  typeBadgeText: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 10,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  ratingText: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 12,
    color: Colors.neutral[700],
  },
  printerName: {
    fontFamily: 'Inter-SemiBold',
    fontSize: Typography.fontSize.md,
    color: Colors.neutral[900],
    marginBottom: 2,
  },
  printerAddress: {
    fontFamily: 'Inter-Regular',
    fontSize: Typography.fontSize.sm,
    color: Colors.neutral[500],
    marginBottom: 4,
  },
  distanceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  distanceText: {
    fontFamily: 'Inter-SemiBold',
    fontSize: Typography.fontSize.sm,
    color: Colors.primary[600],
  },
  servicesContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: Spacing.sm,
  },
  serviceTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: Colors.neutral[100],
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  serviceTagText: {
    fontFamily: 'Inter-Regular',
    fontSize: 10,
    color: Colors.neutral[600],
  },
  hoursRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: Spacing.md,
  },
  hoursText: {
    fontFamily: 'Inter-Regular',
    fontSize: Typography.fontSize.sm,
    color: Colors.neutral[500],
  },
  actionsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Colors.primary[50],
    borderRadius: BORDER_RADIUS.md,
    paddingVertical: 10,
  },
  actionBtnText: {
    fontFamily: 'Inter-SemiBold',
    fontSize: Typography.fontSize.sm,
    color: Colors.primary[600],
  },
  disclaimer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    backgroundColor: Colors.neutral[100],
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    marginTop: Spacing.sm,
  },
  disclaimerText: {
    flex: 1,
    fontFamily: 'Inter-Regular',
    fontSize: 11,
    color: Colors.neutral[500],
    lineHeight: 1.5,
  },
});
