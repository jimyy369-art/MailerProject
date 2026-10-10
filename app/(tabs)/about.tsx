import { View, Text, StyleSheet, ScrollView, Linking, Pressable } from 'react-native';
import { Colors, Typography, Spacing, BORDER_RADIUS, SHADOWS } from '@/constants/theme';
import { PRINT_SIZES } from '@/types';
import {
  Info,
  FileText,
  Image as ImageIcon,
  Printer,
  Sparkles,
  Download,
  Globe,
  Smartphone,
  Check,
} from 'lucide-react-native';

export default function AboutScreen() {
  const features = [
    { icon: FileText, title: '48+ Professional Templates', description: '12 templates each for political, mass mailer, postcard, and real estate categories' },
    { icon: ImageIcon, title: 'Drag & Drop Photo Upload', description: 'Upload your own photos directly into template slots. Photos auto-resize to fit.' },
    { icon: Sparkles, title: 'AI-Powered Text Suggestions', description: 'Get suggested copy tailored to your campaign type and context' },
    { icon: Download, title: 'High-Resolution PDF Export', description: '300 DPI on web for professional printing, 150 DPI on mobile devices' },
    { icon: Printer, title: 'Printer & Mailing House Finder', description: 'Locate nearby printing services and mailing houses based on your location' },
    { icon: Globe, title: 'Cross-Platform', description: 'Works seamlessly on web and mobile devices' },
  ];

  const faqs = [
    { q: 'What is the maximum print size?', a: 'The maximum supported size is 8.5×11 inches (US Letter). Postcard sizes (4×6, 5×7, 6×9, 6×11) are also available.' },
    { q: 'Why is the mobile DPI lower?', a: 'Mobile devices may have memory constraints when generating high-resolution images. 150 DPI on mobile still produces good quality output. For the best print quality, use the web version for 300 DPI export.' },
    { q: 'Can I use my own photos?', a: 'Yes. In the editor, tap any image placeholder to upload your own photo. The photo will automatically resize to fit the slot.' },
    { q: 'What are the supported categories?', a: 'Political campaigns, mass mailers, general postcards, and real estate mailers. Each category has 12 professionally designed templates.' },
    { q: 'Is the PDF ready for printing?', a: 'Yes. The web version exports at 300 DPI, which is the standard for professional printing. The exported PDF can be sent directly to a printer.' },
  ];

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <View style={styles.headerIcon}>
          <Info size={28} color={Colors.primary[600]} strokeWidth={2} />
        </View>
        <Text style={styles.headerTitle}>About MailForge</Text>
        <Text style={styles.headerSubtitle}>
          The all-in-one platform for designing, creating, and printing professional mailer campaigns
        </Text>
      </View>

      {/* Print sizes */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Supported Print Sizes</Text>
        <View style={styles.sizesGrid}>
          {PRINT_SIZES.map((size) => (
            <View key={size.id} style={styles.sizeCard}>
              <View style={styles.sizeIconWrap}>
                <FileText size={20} color={Colors.primary[600]} strokeWidth={2} />
              </View>
              <Text style={styles.sizeLabel}>{size.label}</Text>
              <Text style={styles.sizeDesc}>{size.description}</Text>
            </View>
          ))}
        </View>
        <Text style={styles.sizeNote}>
          Maximum size is 8.5×11 inches. No poster sizes are supported.
        </Text>
      </View>

      {/* Features */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Features</Text>
        <View style={styles.featuresList}>
          {features.map((feature, i) => (
            <View key={i} style={styles.featureRow}>
              <View style={styles.featureIconWrap}>
                <feature.icon size={20} color={Colors.primary[600]} strokeWidth={2} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.featureTitle}>{feature.title}</Text>
                <Text style={styles.featureDesc}>{feature.description}</Text>
              </View>
            </View>
          ))}
        </View>
      </View>

      {/* DPI Info */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Export Quality</Text>
        <View style={styles.dpiCard}>
          <View style={styles.dpiRow}>
            <Globe size={20} color={Colors.success[600]} strokeWidth={2} />
            <View style={{ flex: 1 }}>
              <Text style={styles.dpiLabel}>Web Export</Text>
              <Text style={styles.dpiValue}>300 DPI — Print-ready</Text>
            </View>
          </View>
          <View style={styles.dpiDivider} />
          <View style={styles.dpiRow}>
            <Smartphone size={20} color={Colors.warning[600]} strokeWidth={2} />
            <View style={{ flex: 1 }}>
              <Text style={styles.dpiLabel}>Mobile Export</Text>
              <Text style={styles.dpiValue}>150 DPI — Good quality</Text>
            </View>
          </View>
        </View>
        <Text style={styles.dpiNote}>
          For professional printing, use the web version to export at 300 DPI.
          Mobile devices may have memory constraints at higher resolutions.
        </Text>
      </View>

      {/* FAQ */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Frequently Asked Questions</Text>
        {faqs.map((faq, i) => (
          <View key={i} style={styles.faqCard}>
            <Text style={styles.faqQuestion}>{faq.q}</Text>
            <Text style={styles.faqAnswer}>{faq.a}</Text>
          </View>
        ))}
      </View>

      <View style={{ height: 40 }} />
    </ScrollView>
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
    paddingBottom: Spacing.lg,
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: Colors.neutral[200],
  },
  headerIcon: {
    width: 56,
    height: 56,
    borderRadius: BORDER_RADIUS.lg,
    backgroundColor: Colors.primary[50],
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.md,
  },
  headerTitle: {
    fontFamily: 'Inter-Bold',
    fontSize: Typography.fontSize.xxl,
    color: Colors.neutral[900],
    marginBottom: Spacing.sm,
  },
  headerSubtitle: {
    fontFamily: 'Inter-Regular',
    fontSize: Typography.fontSize.base,
    color: Colors.neutral[500],
    textAlign: 'center',
    lineHeight: 1.5,
  },
  section: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.xl,
  },
  sectionTitle: {
    fontFamily: 'Inter-Bold',
    fontSize: Typography.fontSize.xl,
    color: Colors.neutral[900],
    marginBottom: Spacing.md,
  },
  sizesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
  },
  sizeCard: {
    flex: 1,
    minWidth: 140,
    backgroundColor: Colors.neutral[0],
    borderRadius: BORDER_RADIUS.lg,
    padding: Spacing.md,
    ...SHADOWS.small,
  },
  sizeIconWrap: {
    width: 36,
    height: 36,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: Colors.primary[50],
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.sm,
  },
  sizeLabel: {
    fontFamily: 'Inter-SemiBold',
    fontSize: Typography.fontSize.sm,
    color: Colors.neutral[900],
    marginBottom: 2,
  },
  sizeDesc: {
    fontFamily: 'Inter-Regular',
    fontSize: 11,
    color: Colors.neutral[500],
  },
  sizeNote: {
    fontFamily: 'Inter-Regular',
    fontSize: Typography.fontSize.sm,
    color: Colors.neutral[500],
    marginTop: Spacing.md,
    lineHeight: 1.5,
  },
  featuresList: {
    gap: Spacing.sm,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.md,
    backgroundColor: Colors.neutral[0],
    borderRadius: BORDER_RADIUS.lg,
    padding: Spacing.md,
    ...SHADOWS.small,
  },
  featureIconWrap: {
    width: 40,
    height: 40,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: Colors.primary[50],
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureTitle: {
    fontFamily: 'Inter-SemiBold',
    fontSize: Typography.fontSize.base,
    color: Colors.neutral[900],
    marginBottom: 2,
  },
  featureDesc: {
    fontFamily: 'Inter-Regular',
    fontSize: Typography.fontSize.sm,
    color: Colors.neutral[500],
    lineHeight: 1.5,
  },
  dpiCard: {
    backgroundColor: Colors.neutral[0],
    borderRadius: BORDER_RADIUS.lg,
    padding: Spacing.lg,
    ...SHADOWS.medium,
  },
  dpiRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  dpiLabel: {
    fontFamily: 'Inter-SemiBold',
    fontSize: Typography.fontSize.base,
    color: Colors.neutral[900],
    marginBottom: 2,
  },
  dpiValue: {
    fontFamily: 'Inter-Regular',
    fontSize: Typography.fontSize.sm,
    color: Colors.neutral[500],
  },
  dpiDivider: {
    height: 1,
    backgroundColor: Colors.neutral[200],
    marginVertical: Spacing.md,
  },
  dpiNote: {
    fontFamily: 'Inter-Regular',
    fontSize: Typography.fontSize.sm,
    color: Colors.neutral[500],
    marginTop: Spacing.md,
    lineHeight: 1.5,
  },
  faqCard: {
    backgroundColor: Colors.neutral[0],
    borderRadius: BORDER_RADIUS.lg,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
    ...SHADOWS.small,
  },
  faqQuestion: {
    fontFamily: 'Inter-SemiBold',
    fontSize: Typography.fontSize.base,
    color: Colors.neutral[900],
    marginBottom: 4,
  },
  faqAnswer: {
    fontFamily: 'Inter-Regular',
    fontSize: Typography.fontSize.sm,
    color: Colors.neutral[500],
    lineHeight: 1.5,
  },
});
