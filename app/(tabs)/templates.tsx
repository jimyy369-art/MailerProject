import { useState, useMemo, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, FlatList, Dimensions, RefreshControl } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Colors, Typography, Spacing, BORDER_RADIUS, SHADOWS } from '@/constants/theme';
import { CATEGORY_INFO, TemplateCategory, PRINT_SIZES } from '@/types';
import { getAllTemplates, getCategories } from '@/constants/templates';
import { TemplatePreview } from '@/components/TemplatePreview';
import { Search, Filter, ArrowRight } from 'lucide-react-native';

const { width: screenWidth } = Dimensions.get('window');

type SortMode = 'name' | 'size';

export default function TemplatesScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ category?: string }>();
  const allTemplates = useMemo(() => getAllTemplates(), []);
  const categories = getCategories();

  const [activeCategory, setActiveCategory] = useState<TemplateCategory | 'all'>(
    (params.category as TemplateCategory) || 'all'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortMode>('name');
  const [refreshing, setRefreshing] = useState(false);

  const filteredTemplates = useMemo(() => {
    let result = allTemplates;
    if (activeCategory !== 'all') {
      result = result.filter((t) => t.category === activeCategory);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (t) => t.name.toLowerCase().includes(q) || t.description.toLowerCase().includes(q)
      );
    }
    result = [...result].sort((a, b) => {
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      return b.widthInches * b.heightInches - a.widthInches * a.heightInches;
    });
    return result;
  }, [allTemplates, activeCategory, searchQuery, sortBy]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 500);
  }, []);

  const cardWidth = Math.min(280, screenWidth * 0.42);
  const previewWidth = cardWidth - Spacing.md * 2;

  const renderItem = ({ item }: { item: typeof allTemplates[0] }) => {
    const catInfo = CATEGORY_INFO[item.category];
    const previewH = previewWidth * (item.heightInches / item.widthInches);
    const sizeLabel = PRINT_SIZES.find((s) => s.widthInches === item.widthInches && s.heightInches === item.heightInches);

    return (
      <Pressable
        style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
        onPress={() => router.push({ pathname: '/editor', params: { templateId: item.id } })}
      >
        <View style={styles.cardPreview}>
          <TemplatePreview template={item} width={previewWidth} height={previewH} />
        </View>
        <View style={styles.cardInfo}>
          <View style={styles.cardTopRow}>
            <View style={[styles.categoryTag, { backgroundColor: catInfo.color + '20' }]}>
              <Text style={[styles.categoryTagText, { color: catInfo.color }]}>{catInfo.label}</Text>
            </View>
            <Text style={styles.sizeTag}>{item.widthInches}×{item.heightInches}"</Text>
          </View>
          <Text style={styles.cardName} numberOfLines={1}>{item.name}</Text>
          <Text style={styles.cardDesc} numberOfLines={2}>{item.description}</Text>
          <View style={styles.cardAction}>
            <Text style={styles.cardActionText}>Open Editor</Text>
            <ArrowRight size={14} color={Colors.primary[600]} strokeWidth={2} />
          </View>
        </View>
      </Pressable>
    );
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Template Gallery</Text>
        <Text style={styles.headerSubtitle}>{allTemplates.length} templates across {categories.length} categories</Text>
      </View>

      {/* Search */}
      <View style={styles.searchContainer}>
        <View style={styles.searchInput}>
          <Search size={18} color={Colors.neutral[400]} strokeWidth={2} />
          <Text style={styles.searchPlaceholder} onPress={() => {}}>
            {searchQuery || 'Search templates...'}
          </Text>
          {searchQuery ? (
            <Pressable onPress={() => setSearchQuery('')}>
              <Text style={styles.clearButton}>Clear</Text>
            </Pressable>
          ) : null}
        </View>
      </View>

      {/* Category filter */}
      <View style={styles.categoryBar}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryScroll}>
          <CategoryPill
            label="All"
            active={activeCategory === 'all'}
            onPress={() => setActiveCategory('all')}
            count={allTemplates.length}
          />
          {categories.map((cat) => {
            const info = CATEGORY_INFO[cat];
            const count = allTemplates.filter((t) => t.category === cat).length;
            return (
              <CategoryPill
                key={cat}
                label={info.label}
                active={activeCategory === cat}
                onPress={() => setActiveCategory(cat)}
                count={count}
                color={info.color}
              />
            );
          })}
        </ScrollView>
      </View>

      {/* Sort bar */}
      <View style={styles.sortBar}>
        <View style={styles.sortLeft}>
          <Filter size={14} color={Colors.neutral[500]} strokeWidth={2} />
          <Text style={styles.sortLabel}>{filteredTemplates.length} templates</Text>
        </View>
        <View style={styles.sortButtons}>
          <Pressable onPress={() => setSortBy('name')}>
            <Text style={[styles.sortBtn, sortBy === 'name' && styles.sortBtnActive]}>A-Z</Text>
          </Pressable>
          <Pressable onPress={() => setSortBy('size')}>
            <Text style={[styles.sortBtn, sortBy === 'size' && styles.sortBtnActive]}>Size</Text>
          </Pressable>
        </View>
      </View>

      {/* Template grid */}
      <FlatList
        data={filteredTemplates}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
        numColumns={2}
        contentContainerStyle={styles.grid}
        columnWrapperStyle={styles.gridRow}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary[600]} />}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyTitle}>No templates found</Text>
            <Text style={styles.emptyDesc}>Try a different category or search term</Text>
          </View>
        }
      />
    </View>
  );
}

function CategoryPill({
  label,
  active,
  onPress,
  count,
  color,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
  count: number;
  color?: string;
}) {
  return (
    <Pressable
      style={({ pressed }) => [
        styles.pill,
        active && { backgroundColor: color || Colors.primary[600] },
        pressed && styles.pillPressed,
      ]}
      onPress={onPress}
    >
      <Text style={[styles.pillText, active && styles.pillTextActive]}>{label}</Text>
      <View style={[styles.pillBadge, active && styles.pillBadgeActive]}>
        <Text style={[styles.pillBadgeText, active && styles.pillBadgeTextActive]}>{count}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.neutral[50],
  },
  header: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.xxl + 20,
    paddingBottom: Spacing.md,
    backgroundColor: Colors.neutral[0],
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
  searchContainer: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    backgroundColor: Colors.neutral[0],
    paddingBottom: Spacing.md,
  },
  searchInput: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.neutral[100],
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: 12,
  },
  searchPlaceholder: {
    flex: 1,
    fontFamily: 'Inter-Regular',
    fontSize: Typography.fontSize.base,
    color: Colors.neutral[400],
  },
  clearButton: {
    fontFamily: 'Inter-SemiBold',
    fontSize: Typography.fontSize.sm,
    color: Colors.primary[600],
  },
  categoryBar: {
    backgroundColor: Colors.neutral[0],
    paddingBottom: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.neutral[200],
  },
  categoryScroll: {
    paddingHorizontal: Spacing.lg,
    gap: Spacing.sm,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: Colors.neutral[100],
  },
  pillPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.96 }],
  },
  pillText: {
    fontFamily: 'Inter-SemiBold',
    fontSize: Typography.fontSize.sm,
    color: Colors.neutral[600],
  },
  pillTextActive: {
    color: '#fff',
  },
  pillBadge: {
    backgroundColor: Colors.neutral[200],
    borderRadius: 999,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  pillBadgeActive: {
    backgroundColor: 'rgba(255,255,255,0.25)',
  },
  pillBadgeText: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 10,
    color: Colors.neutral[600],
  },
  pillBadgeTextActive: {
    color: '#fff',
  },
  sortBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    backgroundColor: Colors.neutral[0],
  },
  sortLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sortLabel: {
    fontFamily: 'Inter-Regular',
    fontSize: Typography.fontSize.sm,
    color: Colors.neutral[500],
  },
  sortButtons: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  sortBtn: {
    fontFamily: 'Inter-SemiBold',
    fontSize: Typography.fontSize.sm,
    color: Colors.neutral[400],
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  sortBtnActive: {
    color: Colors.primary[600],
    backgroundColor: Colors.primary[50],
    borderRadius: BORDER_RADIUS.sm,
  },
  grid: {
    padding: Spacing.md,
  },
  gridRow: {
    gap: Spacing.md,
    marginBottom: Spacing.md,
  },
  card: {
    flex: 1,
    backgroundColor: Colors.neutral[0],
    borderRadius: BORDER_RADIUS.lg,
    overflow: 'hidden',
    ...SHADOWS.medium,
  },
  cardPressed: {
    transform: [{ scale: 0.97 }],
    opacity: 0.9,
  },
  cardPreview: {
    padding: Spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.neutral[100],
  },
  cardInfo: {
    padding: Spacing.md,
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  categoryTag: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  categoryTagText: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 10,
  },
  sizeTag: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 10,
    color: Colors.neutral[500],
  },
  cardName: {
    fontFamily: 'Inter-SemiBold',
    fontSize: Typography.fontSize.base,
    color: Colors.neutral[900],
    marginBottom: 2,
  },
  cardDesc: {
    fontFamily: 'Inter-Regular',
    fontSize: Typography.fontSize.sm,
    color: Colors.neutral[500],
    lineHeight: 1.4,
    marginBottom: 8,
  },
  cardAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  cardActionText: {
    fontFamily: 'Inter-SemiBold',
    fontSize: Typography.fontSize.sm,
    color: Colors.primary[600],
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: Spacing.xxl,
  },
  emptyTitle: {
    fontFamily: 'Inter-SemiBold',
    fontSize: Typography.fontSize.lg,
    color: Colors.neutral[600],
    marginBottom: 4,
  },
  emptyDesc: {
    fontFamily: 'Inter-Regular',
    fontSize: Typography.fontSize.sm,
    color: Colors.neutral[400],
  },
});
