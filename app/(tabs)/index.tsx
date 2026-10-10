import { useRef, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Dimensions, Animated } from 'react-native';
import { useRouter } from 'expo-router';
import { Colors, Typography, Spacing, BORDER_RADIUS, SHADOWS } from '@/constants/theme';
import { CATEGORY_INFO, TemplateCategory } from '@/types';
import { getAllTemplates } from '@/constants/templates';
import { TemplatePreview } from '@/components/TemplatePreview';
import {
  ArrowRight,
  LayoutTemplate,
  MapPin,
  Download,
  Sparkles,
  FileText,
  Image as ImageIcon,
  MousePointerClick,
  Printer,
  Check,
} from 'lucide-react-native';

const { width: screenWidth } = Dimensions.get('window');

export default function HomeScreen() {
  const router = useRouter();
  const templates = getAllTemplates();
  const featuredTemplates = [
    templates.find((t) => t.id === 'pol-1'),
    templates.find((t) => t.id === 'mm-1'),
    templates.find((t) => t.id === 're-1'),
    templates.find((t) => t.id === 'pc-1'),
  ].filter(Boolean);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 600,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const previewWidth = Math.min(180, screenWidth * 0.4);

  const features = [
    { icon: LayoutTemplate, title: '12+ Templates per Category', description: 'Professionally designed templates for political, mass mailer, postcard, and real estate campaigns' },
    { icon: MousePointerClick, title: 'Drag & Drop Editor', description: 'Move text and photos around the canvas with intuitive touch controls' },
    { icon: ImageIcon, title: 'Photo Upload', description: 'Drop in your own photos — they automatically resize to fit the slot' },
    { icon: Sparkles, title: 'AI Text Suggestions', description: 'Get suggested text tailored to your campaign type and context' },
    { icon: Download, title: '300 DPI PDF Export', description: 'Print-ready output at 300 DPI on web, 150 DPI on mobile' },
    { icon: MapPin, title: 'Find Local Printers', description: 'Locate printers and mailing houses near your location' },
  ];

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Hero Section */}
      <View style={styles.hero}>
        <View style={styles.heroContent}>
          <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}>
            <View style={styles.badge}>
              <Sparkles size={14} color={Colors.primary[600]} strokeWidth={2} />
              <Text style={styles.badgeText}>All-in-one mailer design tool</Text>
            </View>
            <Text style={styles.heroTitle}>Design professional mailers in minutes</Text>
            <Text style={styles.heroSubtitle}>
              Create print-ready political, mass mailer, postcard, and real estate campaigns.
              Pick a template, customize it, export a 300 DPI PDF, and find a local printer — all in one place.
            </Text>
            <View style={styles.heroButtons}>
              <Pressable
                style={({ pressed }) => [styles.primaryButton, pressed && styles.buttonPressed]}
                onPress={() => router.push('/(tabs)/templates')}
              >
                <Text style={styles.primaryButtonText}>Browse Templates</Text>
                <ArrowRight size={18} color="#fff" strokeWidth={2} />
              </Pressable>
              <Pressable
                style={({ pressed }) => [styles.secondaryButton, pressed && styles.buttonPressed]}
                onPress={() => router.push('/(tabs)/printers')}
              >
                <MapPin size={18} color={Colors.primary[600]} strokeWidth={2} />
                <Text style={styles.secondaryButtonText}>Find Printers</Text>
              </Pressable>
            </View>
          </Animated.View>
        </View>
      </View>

      {/* Stats bar */}
      <View style={styles.statsBar}>
        <StatItem value="48+" label="Templates" />
        <View style={styles.statDivider} />
        <StatItem value="4" label="Categories" />
        <View style={styles.statDivider} />
        <StatItem value="300" label="DPI Output" />
        <View style={styles.statDivider} />
        <StatItem value="4+" label="Print Sizes" />
      </View>

      {/* Featured Templates */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Featured Templates</Text>
          <Pressable onPress={() => router.push('/(tabs)/templates')}>
            <Text style={styles.sectionLink}>View all</Text>
          </Pressable>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.featuredScroll}>
          {featuredTemplates.map((tpl) => {
            if (!tpl) return null;
            const catInfo = CATEGORY_INFO[tpl.category];
            const previewH = previewWidth * (tpl.heightInches / tpl.widthInches);
            return (
              <Pressable
                key={tpl.id}
                style={({ pressed }) => [styles.featuredCard, pressed && styles.cardPressed]}
                onPress={() => router.push({ pathname: '/editor', params: { templateId: tpl.id } })}
              >
                <View style={styles.featuredPreview}>
                  <TemplatePreview template={tpl} width={previewWidth} height={previewH} />
                </View>
                <View style={styles.featuredInfo}>
                  <View style={[styles.categoryTag, { backgroundColor: catInfo.color + '20' }]}>
                    <Text style={[styles.categoryTagText, { color: catInfo.color }]}>{catInfo.label}</Text>
                  </View>
                  <Text style={styles.featuredName} numberOfLines={1}>{tpl.name}</Text>
                  <Text style={styles.featuredDesc} numberOfLines={2}>{tpl.description}</Text>
                </View>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {/* Categories */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Campaign Categories</Text>
        <View style={styles.categoryGrid}>
          {(Object.keys(CATEGORY_INFO) as TemplateCategory[]).map((cat) => {
            const info = CATEGORY_INFO[cat];
            const count = templates.filter((t) => t.category === cat).length;
            return (
              <Pressable
                key={cat}
                style={({ pressed }) => [styles.categoryCard, pressed && styles.cardPressed]}
                onPress={() => router.push({ pathname: '/(tabs)/templates', params: { category: cat } })}
              >
                <View style={[styles.categoryIcon, { backgroundColor: info.color }]}>
                  <CategoryIcon name={info.icon} />
                </View>
                <Text style={styles.categoryName}>{info.label}</Text>
                <Text style={styles.categoryCount}>{count} templates</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Features */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Everything you need</Text>
        <View style={styles.featuresGrid}>
          {features.map((feature, i) => (
            <View key={i} style={styles.featureCard}>
              <View style={styles.featureIcon}>
                <feature.icon size={22} color={Colors.primary[600]} strokeWidth={2} />
              </View>
              <Text style={styles.featureTitle}>{feature.title}</Text>
              <Text style={styles.featureDesc}>{feature.description}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* How it works */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>How it works</Text>
        <View style={styles.stepsContainer}>
          <StepCard step="1" title="Choose a template" description="Pick from 48+ templates across 4 categories" icon={LayoutTemplate} />
          <StepCard step="2" title="Customize" description="Edit text, drag in photos, and apply AI suggestions" icon={MousePointerClick} />
          <StepCard step="3" title="Export PDF" description="Download a 300 DPI print-ready PDF" icon={FileText} />
          <StepCard step="4" title="Print & mail" description="Find a local printer or mailing house" icon={Printer} />
        </View>
      </View>

      {/* CTA */}
      <View style={styles.ctaSection}>
        <View style={styles.ctaCard}>
          <Text style={styles.ctaTitle}>Ready to create your campaign?</Text>
          <Text style={styles.ctaSubtitle}>Start with a template and have a print-ready PDF in minutes.</Text>
          <Pressable
            style={({ pressed }) => [styles.ctaButton, pressed && styles.buttonPressed]}
            onPress={() => router.push('/(tabs)/templates')}
          >
            <Text style={styles.ctaButtonText}>Get Started</Text>
            <ArrowRight size={18} color="#fff" strokeWidth={2} />
          </Pressable>
          <View style={styles.ctaChecks}>
            <View style={styles.checkRow}>
              <Check size={14} color={Colors.success[500]} strokeWidth={2} />
              <Text style={styles.checkText}>No design experience needed</Text>
            </View>
            <View style={styles.checkRow}>
              <Check size={14} color={Colors.success[500]} strokeWidth={2} />
              <Text style={styles.checkText}>Print-ready 300 DPI output</Text>
            </View>
            <View style={styles.checkRow}>
              <Check size={14} color={Colors.success[500]} strokeWidth={2} />
              <Text style={styles.checkText}>Works on web and mobile</Text>
            </View>
          </View>
        </View>
      </View>

      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

function StatItem({ value, label }: { value: string; label: string }) {
  return (
    <View style={styles.statItem}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function StepCard({ step, title, description, icon: Icon }: { step: string; title: string; description: string; icon: typeof LayoutTemplate }) {
  return (
    <View style={styles.stepCard}>
      <View style={styles.stepNumberRow}>
        <View style={styles.stepNumber}>
          <Text style={styles.stepNumberText}>{step}</Text>
        </View>
        <Icon size={20} color={Colors.primary[500]} strokeWidth={2} />
      </View>
      <Text style={styles.stepTitle}>{title}</Text>
      <Text style={styles.stepDesc}>{description}</Text>
    </View>
  );
}

function CategoryIcon({ name }: { name: string }) {
  const icons: Record<string, typeof LayoutTemplate> = {
    landmark: require('lucide-react-native').Landmark,
    mail: require('lucide-react-native').Mail,
    image: require('lucide-react-native').Image,
    home: require('lucide-react-native').Home,
  };
  const Icon = icons[name] || LayoutTemplate;
  return <Icon size={24} color="#fff" strokeWidth={2} />;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.neutral[50],
  },
  hero: {
    backgroundColor: Colors.neutral[0],
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.xxl + 20,
    paddingBottom: Spacing.xl,
    borderBottomWidth: 1,
    borderBottomColor: Colors.neutral[200],
  },
  heroContent: {
    maxWidth: 640,
    alignSelf: 'center',
    width: '100%',
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.primary[50],
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    alignSelf: 'flex-start',
    marginBottom: Spacing.md,
  },
  badgeText: {
    fontFamily: 'Inter-SemiBold',
    fontSize: Typography.fontSize.sm,
    color: Colors.primary[600],
  },
  heroTitle: {
    fontFamily: 'Inter-Bold',
    fontSize: Typography.fontSize.display,
    color: Colors.neutral[900],
    lineHeight: 1.15,
    marginBottom: Spacing.md,
  },
  heroSubtitle: {
    fontFamily: 'Inter-Regular',
    fontSize: Typography.fontSize.base,
    color: Colors.neutral[600],
    lineHeight: 1.6,
    marginBottom: Spacing.lg,
  },
  heroButtons: {
    flexDirection: 'row',
    gap: Spacing.sm,
    flexWrap: 'wrap',
  },
  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.primary[600],
    paddingHorizontal: Spacing.lg,
    paddingVertical: 14,
    borderRadius: BORDER_RADIUS.md,
    ...SHADOWS.small,
  },
  primaryButtonText: {
    fontFamily: 'Inter-SemiBold',
    fontSize: Typography.fontSize.base,
    color: '#fff',
  },
  secondaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.primary[50],
    paddingHorizontal: Spacing.lg,
    paddingVertical: 14,
    borderRadius: BORDER_RADIUS.md,
  },
  secondaryButtonText: {
    fontFamily: 'Inter-SemiBold',
    fontSize: Typography.fontSize.base,
    color: Colors.primary[600],
  },
  buttonPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
  statsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    backgroundColor: Colors.neutral[0],
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.neutral[200],
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontFamily: 'Inter-Bold',
    fontSize: Typography.fontSize.lg,
    color: Colors.primary[600],
  },
  statLabel: {
    fontFamily: 'Inter-Regular',
    fontSize: Typography.fontSize.sm,
    color: Colors.neutral[500],
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    height: 24,
    backgroundColor: Colors.neutral[200],
  },
  section: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.xl,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  sectionTitle: {
    fontFamily: 'Inter-Bold',
    fontSize: Typography.fontSize.xl,
    color: Colors.neutral[900],
    marginBottom: Spacing.md,
  },
  sectionLink: {
    fontFamily: 'Inter-SemiBold',
    fontSize: Typography.fontSize.sm,
    color: Colors.primary[600],
  },
  featuredScroll: {
    gap: Spacing.md,
    paddingRight: Spacing.lg,
  },
  featuredCard: {
    width: 230,
    backgroundColor: Colors.neutral[0],
    borderRadius: BORDER_RADIUS.lg,
    ...SHADOWS.medium,
    overflow: 'hidden',
  },
  cardPressed: {
    transform: [{ scale: 0.97 }],
  },
  featuredPreview: {
    padding: Spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.neutral[100],
  },
  featuredInfo: {
    padding: Spacing.md,
  },
  categoryTag: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    alignSelf: 'flex-start',
    marginBottom: 6,
  },
  categoryTagText: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 10,
  },
  featuredName: {
    fontFamily: 'Inter-SemiBold',
    fontSize: Typography.fontSize.base,
    color: Colors.neutral[900],
    marginBottom: 2,
  },
  featuredDesc: {
    fontFamily: 'Inter-Regular',
    fontSize: Typography.fontSize.sm,
    color: Colors.neutral[500],
    lineHeight: 1.4,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
  },
  categoryCard: {
    flex: 1,
    minWidth: 140,
    backgroundColor: Colors.neutral[0],
    borderRadius: BORDER_RADIUS.lg,
    padding: Spacing.lg,
    alignItems: 'center',
    ...SHADOWS.small,
  },
  categoryIcon: {
    width: 48,
    height: 48,
    borderRadius: BORDER_RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.sm,
  },
  categoryName: {
    fontFamily: 'Inter-SemiBold',
    fontSize: Typography.fontSize.base,
    color: Colors.neutral[900],
    marginBottom: 2,
  },
  categoryCount: {
    fontFamily: 'Inter-Regular',
    fontSize: Typography.fontSize.sm,
    color: Colors.neutral[500],
  },
  featuresGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
  },
  featureCard: {
    flex: 1,
    minWidth: 200,
    backgroundColor: Colors.neutral[0],
    borderRadius: BORDER_RADIUS.lg,
    padding: Spacing.lg,
    ...SHADOWS.small,
  },
  featureIcon: {
    width: 40,
    height: 40,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: Colors.primary[50],
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.sm,
  },
  featureTitle: {
    fontFamily: 'Inter-SemiBold',
    fontSize: Typography.fontSize.base,
    color: Colors.neutral[900],
    marginBottom: 4,
  },
  featureDesc: {
    fontFamily: 'Inter-Regular',
    fontSize: Typography.fontSize.sm,
    color: Colors.neutral[500],
    lineHeight: 1.5,
  },
  stepsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
  },
  stepCard: {
    flex: 1,
    minWidth: 160,
    backgroundColor: Colors.neutral[0],
    borderRadius: BORDER_RADIUS.lg,
    padding: Spacing.lg,
    ...SHADOWS.small,
  },
  stepNumberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: Spacing.sm,
  },
  stepNumber: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Colors.primary[600],
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumberText: {
    fontFamily: 'Inter-Bold',
    fontSize: 13,
    color: '#fff',
  },
  stepTitle: {
    fontFamily: 'Inter-SemiBold',
    fontSize: Typography.fontSize.base,
    color: Colors.neutral[900],
    marginBottom: 4,
  },
  stepDesc: {
    fontFamily: 'Inter-Regular',
    fontSize: Typography.fontSize.sm,
    color: Colors.neutral[500],
    lineHeight: 1.5,
  },
  ctaSection: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.xl,
  },
  ctaCard: {
    backgroundColor: Colors.neutral[900],
    borderRadius: BORDER_RADIUS.xl,
    padding: Spacing.xl,
    alignItems: 'center',
    ...SHADOWS.large,
  },
  ctaTitle: {
    fontFamily: 'Inter-Bold',
    fontSize: Typography.fontSize.xxl,
    color: Colors.neutral[0],
    textAlign: 'center',
    marginBottom: Spacing.sm,
  },
  ctaSubtitle: {
    fontFamily: 'Inter-Regular',
    fontSize: Typography.fontSize.base,
    color: Colors.neutral[300],
    textAlign: 'center',
    marginBottom: Spacing.lg,
    lineHeight: 1.5,
  },
  ctaButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.primary[500],
    paddingHorizontal: Spacing.xl,
    paddingVertical: 14,
    borderRadius: BORDER_RADIUS.md,
  },
  ctaButtonText: {
    fontFamily: 'Inter-SemiBold',
    fontSize: Typography.fontSize.base,
    color: '#fff',
  },
  ctaChecks: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: Spacing.sm,
    marginTop: Spacing.lg,
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  checkText: {
    fontFamily: 'Inter-Regular',
    fontSize: Typography.fontSize.sm,
    color: Colors.neutral[300],
  },
});
