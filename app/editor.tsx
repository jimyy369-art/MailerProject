import { useState, useRef, useCallback, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  TextInput,
  Dimensions,
  Platform,
  Alert,
  ActivityIndicator,
  Modal,
  PanResponder,
  LayoutChangeEvent,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Colors, Typography, Spacing, BORDER_RADIUS, SHADOWS } from '@/constants/theme';
import { Template, EditorElement, CATEGORY_INFO } from '@/types';
import { getTemplateById } from '@/constants/templates';
import { generateTextSuggestions, getQuickTextOptions, Suggestion } from '@/utils/aiSuggestions';
import { downloadPDF, downloadPNG, getDPIInfo } from '@/utils/pdfExport';
import {
  ArrowLeft,
  Download,
  Sparkles,
  Type,
  Image as ImageIcon,
  Square,
  Trash2,
  Bold,
  AlignLeft,
  AlignCenter,
  AlignRight,
  ChevronUp,
  ChevronDown,
  X,
  Check,
  FileText,
  Layers,
  Plus,
  ZoomIn,
  ZoomOut,
} from 'lucide-react-native';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

const FONT_COLORS = [
  '#171717', '#ffffff', '#dc2626', '#ea580c', '#d97706',
  '#15803d', '#0891b2', '#1e40af', '#4338ca', '#7c2d12',
  '#525252', '#737373',
];

const SHAPE_COLORS = [
  '#1e40af', '#dc2626', '#15803d', '#ea580c', '#0e7490',
  '#4338ca', '#171717', '#ffffff', '#f59e0b', '#7c2d12',
];

const FONT_SIZES = [9, 10, 11, 12, 13, 14, 16, 18, 20, 24, 28, 32, 36, 42];

let _newElId = 1000;
function genId(): string {
  _newElId += 1;
  return `usr-${_newElId}`;
}

export default function EditorScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ templateId: string }>();
  const template = useMemo(() => getTemplateById(params.templateId || ''), [params.templateId]);

  const [elements, setElements] = useState<EditorElement[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [showAiPanel, setShowAiPanel] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportResult, setExportResult] = useState<{ success: boolean; message: string } | null>(null);
  const [canvasLayout, setCanvasLayout] = useState({ x: 0, y: 0, width: 0, height: 0 });
  const canvasRef = useRef<View>(null);
  const dpiInfo = getDPIInfo();

  useEffect(() => {
    if (template) {
      setElements(template.elements.map((el) => ({ ...el })));
    }
  }, [template]);

  const selectedElement = useMemo(
    () => elements.find((e) => e.id === selectedId) || null,
    [elements, selectedId]
  );

  const suggestions = useMemo(() => (template ? generateTextSuggestions(template) : []), [template]);
  const quickHeadlines = useMemo(() => (template ? getQuickTextOptions(template) : []), [template]);

  // Calculate canvas display size to fit screen while maintaining aspect ratio
  const canvasDisplaySize = useMemo(() => {
    if (!template) return { width: 300, height: 400 };
    const maxW = screenWidth - Spacing.lg * 2;
    const maxH = screenHeight - 280;
    const ratio = template.widthInches / template.heightInches;
    let w = maxW * zoom;
    let h = w / ratio;
    if (h > maxH * zoom) {
      h = maxH * zoom;
      w = h * ratio;
    }
    return { width: w, height: h };
  }, [template, zoom]);

  const scale = useMemo(() => {
    if (!template) return 1;
    return canvasDisplaySize.width / template.widthInches;
  }, [template, canvasDisplaySize]);

  const updateElement = useCallback((id: string, updates: Partial<EditorElement>) => {
    setElements((prev) => prev.map((el) => (el.id === id ? { ...el, ...updates } : el)));
  }, []);

  const deleteElement = useCallback((id: string) => {
    setElements((prev) => prev.filter((el) => el.id !== id));
    setSelectedId(null);
  }, []);

  const addTextElement = useCallback(() => {
    const newEl: EditorElement = {
      id: genId(),
      type: 'text',
      x: 1,
      y: 1,
      width: 4,
      height: 0.8,
      text: 'New Text',
      fontSize: 16,
      fontWeight: 'normal',
      color: '#171717',
      fontFamily: 'Inter-Regular',
      textAlign: 'left',
      lineHeight: 1.4,
      zIndex: 10,
    };
    setElements((prev) => [...prev, newEl]);
    setSelectedId(newEl.id);
  }, []);

  const addImageElement = useCallback(() => {
    const newEl: EditorElement = {
      id: genId(),
      type: 'image',
      x: 1,
      y: 2,
      width: 4,
      height: 3,
      objectFit: 'cover',
      borderRadius: 0,
      zIndex: 2,
    };
    setElements((prev) => [...prev, newEl]);
    setSelectedId(newEl.id);
  }, []);

  const addShapeElement = useCallback(() => {
    const newEl: EditorElement = {
      id: genId(),
      type: 'shape',
      x: 1,
      y: 3,
      width: 3,
      height: 2,
      shapeType: 'rect',
      fill: Colors.primary[600],
      borderRadius: 0,
      zIndex: 1,
    };
    setElements((prev) => [...prev, newEl]);
    setSelectedId(newEl.id);
  }, []);

  const handleImageUpload = useCallback((elId: string) => {
    if (Platform.OS !== 'web') {
      Alert.alert('Info', 'Image upload is available in the web version.');
      return;
    }
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = (e: Event) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = reader.result as string;
        updateElement(elId, { imageUri: dataUrl });
      };
      reader.readAsDataURL(file);
    };
    input.click();
  }, [updateElement]);

  const applySuggestion = useCallback((suggestion: Suggestion, targetElId?: string) => {
    if (targetElId) {
      updateElement(targetElId, { text: suggestion.text });
    } else if (selectedElement?.type === 'text') {
      updateElement(selectedElement.id, { text: suggestion.text });
    } else {
      const newEl: EditorElement = {
        id: genId(),
        type: 'text',
        x: 0.5,
        y: 0.5,
        width: template ? template.widthInches - 1 : 6,
        height: 1.5,
        text: suggestion.text,
        fontSize: 14,
        fontWeight: 'normal',
        color: '#171717',
        fontFamily: 'Inter-Regular',
        textAlign: 'center',
        lineHeight: 1.5,
        zIndex: 10,
      };
      setElements((prev) => [...prev, newEl]);
      setSelectedId(newEl.id);
    }
  }, [selectedElement, template, updateElement]);

  const applyHeadline = useCallback((headline: string) => {
    if (selectedElement?.type === 'text') {
      updateElement(selectedElement.id, { text: headline, fontSize: 24, fontWeight: 'bold' });
    } else {
      const newEl: EditorElement = {
        id: genId(),
        type: 'text',
        x: 0.5,
        y: 0.5,
        width: template ? template.widthInches - 1 : 6,
        height: 1,
        text: headline,
        fontSize: 24,
        fontWeight: 'bold',
        color: '#171717',
        fontFamily: 'Inter-Bold',
        textAlign: 'center',
        lineHeight: 1.2,
        zIndex: 10,
      };
      setElements((prev) => [...prev, newEl]);
      setSelectedId(newEl.id);
    }
  }, [selectedElement, template, updateElement]);

  const bringForward = useCallback((id: string) => {
    setElements((prev) => prev.map((el) => (el.id === id ? { ...el, zIndex: el.zIndex + 1 } : el)));
  }, []);

  const sendBackward = useCallback((id: string) => {
    setElements((prev) => prev.map((el) => (el.id === id ? { ...el, zIndex: Math.max(0, el.zIndex - 1) } : el)));
  }, []);

  const handleExportPDF = useCallback(async () => {
    if (!template) return;
    setExporting(true);
    setExportResult(null);
    try {
      const result = await downloadPDF(template, elements);
      setExportResult({
        success: result.success,
        message: result.success
          ? `PDF exported at ${dpiInfo.dpi} DPI successfully!`
          : result.error || 'Export failed.',
      });
    } catch (err) {
      setExportResult({
        success: false,
        message: err instanceof Error ? err.message : 'Export failed.',
      });
    }
    setExporting(false);
  }, [template, elements, dpiInfo.dpi]);

  const handleExportPNG = useCallback(async () => {
    if (!template) return;
    setExporting(true);
    setExportResult(null);
    try {
      const result = await downloadPNG(template, elements);
      setExportResult({
        success: result.success,
        message: result.success
          ? `PNG exported at ${dpiInfo.dpi} DPI successfully!`
          : result.error || 'Export failed.',
      });
    } catch (err) {
      setExportResult({
        success: false,
        message: err instanceof Error ? err.message : 'Export failed.',
      });
    }
    setExporting(false);
  }, [template, elements, dpiInfo.dpi]);

  const onCanvasLayout = useCallback((e: LayoutChangeEvent) => {
    setCanvasLayout({
      x: e.nativeEvent.layout.x,
      y: e.nativeEvent.layout.y,
      width: e.nativeEvent.layout.width,
      height: e.nativeEvent.layout.height,
    });
  }, []);

  if (!template) {
    return (
      <View style={styles.notFound}>
        <Text style={styles.notFoundText}>Template not found</Text>
        <Pressable style={styles.backBtn} onPress={() => router.back()}>
          <Text style={styles.backBtnText}>Go back</Text>
        </Pressable>
      </View>
    );
  }

  const catInfo = CATEGORY_INFO[template.category];
  const sortedElements = [...elements].sort((a, b) => a.zIndex - b.zIndex);

  return (
    <View style={styles.container}>
      {/* Top bar */}
      <View style={styles.topBar}>
        <Pressable style={styles.topBarBtn} onPress={() => router.back()}>
          <ArrowLeft size={20} color={Colors.neutral[700]} strokeWidth={2} />
        </Pressable>
        <View style={styles.topBarCenter}>
          <Text style={styles.topBarTitle} numberOfLines={1}>{template.name}</Text>
          <View style={styles.topBarMeta}>
            <View style={[styles.topBarTag, { backgroundColor: catInfo.color + '20' }]}>
              <Text style={[styles.topBarTagText, { color: catInfo.color }]}>{catInfo.label}</Text>
            </View>
            <Text style={styles.topBarSize}>{template.widthInches}×{template.heightInches}"</Text>
            <Text style={styles.topBarDpi}>{dpiInfo.label}</Text>
          </View>
        </View>
        <Pressable style={styles.topBarExport} onPress={() => setShowExportModal(true)}>
          <Download size={18} color="#fff" strokeWidth={2} />
          <Text style={styles.topBarExportText}>Export</Text>
        </Pressable>
      </View>

      {/* Canvas area */}
      <ScrollView
        style={styles.canvasScroll}
        contentContainerStyle={styles.canvasScrollContent}
        showsVerticalScrollIndicator={false}
        horizontal={false}
      >
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.horizontalScroll}
          contentContainerStyle={styles.horizontalScrollContent}
        >
          <Pressable onPress={() => setSelectedId(null)}>
            <View
              ref={canvasRef}
              onLayout={onCanvasLayout}
              style={[
                styles.canvas,
                {
                  width: canvasDisplaySize.width,
                  height: canvasDisplaySize.height,
                  backgroundColor: template.bgColor,
                },
              ]}
            >
              {sortedElements.map((el) => (
                <CanvasElement
                  key={el.id}
                  element={el}
                  scale={scale}
                  isSelected={el.id === selectedId}
                  onSelect={() => setSelectedId(el.id)}
                  onUpdate={(updates) => updateElement(el.id, updates)}
                  onUploadImage={() => handleImageUpload(el.id)}
                  canvasWidth={canvasDisplaySize.width}
                  canvasHeight={canvasDisplaySize.height}
                />
              ))}
            </View>
          </Pressable>
        </ScrollView>
      </ScrollView>

      {/* Zoom controls */}
      <View style={styles.zoomBar}>
        <Pressable style={styles.zoomBtn} onPress={() => setZoom((z) => Math.max(0.5, z - 0.25))}>
          <ZoomOut size={16} color={Colors.neutral[600]} strokeWidth={2} />
        </Pressable>
        <Text style={styles.zoomLabel}>{Math.round(zoom * 100)}%</Text>
        <Pressable style={styles.zoomBtn} onPress={() => setZoom((z) => Math.min(2, z + 0.25))}>
          <ZoomIn size={16} color={Colors.neutral[600]} strokeWidth={2} />
        </Pressable>
        <View style={styles.zoomDivider} />
        <Pressable style={styles.aiBtn} onPress={() => setShowAiPanel(true)}>
          <Sparkles size={15} color={Colors.primary[600]} strokeWidth={2} />
          <Text style={styles.aiBtnText}>AI Suggestions</Text>
        </Pressable>
      </View>

      {/* Bottom toolbar */}
      <View style={styles.bottomBar}>
        {/* Add elements */}
        <View style={styles.addSection}>
          <Text style={styles.sectionLabel}>Add:</Text>
          <Pressable style={styles.addBtn} onPress={addTextElement}>
            <Type size={16} color={Colors.primary[600]} strokeWidth={2} />
            <Text style={styles.addBtnText}>Text</Text>
          </Pressable>
          <Pressable style={styles.addBtn} onPress={addImageElement}>
            <ImageIcon size={16} color={Colors.primary[600]} strokeWidth={2} />
            <Text style={styles.addBtnText}>Image</Text>
          </Pressable>
          <Pressable style={styles.addBtn} onPress={addShapeElement}>
            <Square size={16} color={Colors.primary[600]} strokeWidth={2} />
            <Text style={styles.addBtnText}>Shape</Text>
          </Pressable>
        </View>

        {/* Selected element properties */}
        {selectedElement && (
          <View style={styles.propertiesSection}>
            <View style={styles.propsDivider} />
            <Text style={styles.sectionLabel}>
              {selectedElement.type === 'text' ? 'Text' : selectedElement.type === 'image' ? 'Image' : 'Shape'}:
            </Text>

            {selectedElement.type === 'text' && (
              <View style={styles.propsRow}>
                <Pressable
                  style={[styles.propBtn, selectedElement.fontWeight === 'bold' && styles.propBtnActive]}
                  onPress={() => updateElement(selectedElement.id, { fontWeight: selectedElement.fontWeight === 'bold' ? 'normal' : 'bold' })}
                >
                  <Bold size={14} color={selectedElement.fontWeight === 'bold' ? '#fff' : Colors.neutral[600]} strokeWidth={2} />
                </Pressable>
                <Pressable
                  style={[styles.propBtn, selectedElement.textAlign === 'left' && styles.propBtnActive]}
                  onPress={() => updateElement(selectedElement.id, { textAlign: 'left' })}
                >
                  <AlignLeft size={14} color={selectedElement.textAlign === 'left' ? '#fff' : Colors.neutral[600]} strokeWidth={2} />
                </Pressable>
                <Pressable
                  style={[styles.propBtn, selectedElement.textAlign === 'center' && styles.propBtnActive]}
                  onPress={() => updateElement(selectedElement.id, { textAlign: 'center' })}
                >
                  <AlignCenter size={14} color={selectedElement.textAlign === 'center' ? '#fff' : Colors.neutral[600]} strokeWidth={2} />
                </Pressable>
                <Pressable
                  style={[styles.propBtn, selectedElement.textAlign === 'right' && styles.propBtnActive]}
                  onPress={() => updateElement(selectedElement.id, { textAlign: 'right' })}
                >
                  <AlignRight size={14} color={selectedElement.textAlign === 'right' ? '#fff' : Colors.neutral[600]} strokeWidth={2} />
                </Pressable>
              </View>
            )}

            {selectedElement.type === 'text' && (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.colorScroll}>
                {FONT_COLORS.map((color) => (
                  <Pressable
                    key={color}
                    style={[styles.colorSwatch, { backgroundColor: color }, selectedElement.color === color && styles.colorSwatchActive]}
                    onPress={() => updateElement(selectedElement.id, { color })}
                  />
                ))}
              </ScrollView>
            )}

            {selectedElement.type === 'shape' && (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.colorScroll}>
                {SHAPE_COLORS.map((color) => (
                  <Pressable
                    key={color}
                    style={[styles.colorSwatch, { backgroundColor: color }, selectedElement.fill === color && styles.colorSwatchActive]}
                    onPress={() => updateElement(selectedElement.id, { fill: color })}
                  />
                ))}
              </ScrollView>
            )}

            {selectedElement.type === 'text' && (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.fontSizeScroll}>
                {FONT_SIZES.map((size) => (
                  <Pressable
                    key={size}
                    style={[styles.fontSizeBtn, selectedElement.fontSize === size && styles.fontSizeBtnActive]}
                    onPress={() => updateElement(selectedElement.id, { fontSize: size })}
                  >
                    <Text style={[styles.fontSizeText, selectedElement.fontSize === size && styles.fontSizeTextActive]}>{size}</Text>
                  </Pressable>
                ))}
              </ScrollView>
            )}

            {selectedElement.type === 'image' && (
              <Pressable style={styles.uploadBtn} onPress={() => handleImageUpload(selectedElement.id)}>
                <ImageIcon size={14} color={Colors.primary[600]} strokeWidth={2} />
                <Text style={styles.uploadBtnText}>Upload Photo</Text>
              </Pressable>
            )}

            <View style={styles.propsRow}>
              <Pressable style={styles.propBtn} onPress={() => bringForward(selectedElement.id)}>
                <ChevronUp size={14} color={Colors.neutral[600]} strokeWidth={2} />
              </Pressable>
              <Pressable style={styles.propBtn} onPress={() => sendBackward(selectedElement.id)}>
                <ChevronDown size={14} color={Colors.neutral[600]} strokeWidth={2} />
              </Pressable>
              <Pressable style={[styles.propBtn, styles.deleteBtn]} onPress={() => deleteElement(selectedElement.id)}>
                <Trash2 size={14} color={Colors.error[500]} strokeWidth={2} />
              </Pressable>
            </View>
          </View>
        )}
      </View>

      {/* AI Suggestions Panel */}
      <Modal
        visible={showAiPanel}
        animationType="slide"
        transparent
        onRequestClose={() => setShowAiPanel(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.aiPanel}>
            <View style={styles.aiPanelHeader}>
              <View style={styles.aiPanelTitleRow}>
                <View style={styles.aiIconWrap}>
                  <Sparkles size={18} color={Colors.primary[600]} strokeWidth={2} />
                </View>
                <View>
                  <Text style={styles.aiPanelTitle}>AI Text Suggestions</Text>
                  <Text style={styles.aiPanelSubtitle}>Tailored for {catInfo.label} campaigns</Text>
                </View>
              </View>
              <Pressable style={styles.closeBtn} onPress={() => setShowAiPanel(false)}>
                <X size={20} color={Colors.neutral[500]} strokeWidth={2} />
              </Pressable>
            </View>

            <ScrollView style={styles.aiPanelBody} showsVerticalScrollIndicator={false}>
              {/* Quick Headlines */}
              <Text style={styles.aiSectionLabel}>Quick Headlines</Text>
              <Text style={styles.aiSectionHint}>Tap to add or replace selected text</Text>
              <View style={styles.headlineGrid}>
                {quickHeadlines.map((headline, i) => (
                  <Pressable
                    key={i}
                    style={({ pressed }) => [styles.headlineCard, pressed && styles.cardPressed]}
                    onPress={() => {
                      applyHeadline(headline);
                      setShowAiPanel(false);
                    }}
                  >
                    <Text style={styles.headlineText}>{headline}</Text>
                  </Pressable>
                ))}
              </View>

              {/* Body Text Suggestions */}
              <Text style={[styles.aiSectionLabel, { marginTop: Spacing.lg }]}>Body Text Suggestions</Text>
              <Text style={styles.aiSectionHint}>Context: {template.aiContext}</Text>
              <View style={styles.suggestionList}>
                {suggestions.map((sug) => (
                  <Pressable
                    key={sug.id}
                    style={({ pressed }) => [styles.suggestionCard, pressed && styles.cardPressed]}
                    onPress={() => {
                      applySuggestion(sug);
                      setShowAiPanel(false);
                    }}
                  >
                    <View style={styles.suggestionIconWrap}>
                      <Type size={14} color={Colors.primary[600]} strokeWidth={2} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.suggestionText}>{sug.text}</Text>
                      <Text style={styles.suggestionContext}>{sug.context}</Text>
                    </View>
                    <Plus size={16} color={Colors.primary[500]} strokeWidth={2} />
                  </Pressable>
                ))}
              </View>

              <View style={styles.aiInfoBox}>
                <Sparkles size={14} color={Colors.primary[500]} strokeWidth={2} />
                <Text style={styles.aiInfoText}>
                  Suggestions are generated based on your template's category and context. Tap any suggestion to insert it into your design.
                </Text>
              </View>

              <View style={{ height: Spacing.lg }} />
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Export Modal */}
      <Modal
        visible={showExportModal}
        animationType="fade"
        transparent
        onRequestClose={() => { setShowExportModal(false); setExportResult(null); }}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.exportModal}>
            <View style={styles.exportModalHeader}>
              <Text style={styles.exportModalTitle}>Export Your Design</Text>
              <Pressable style={styles.closeBtn} onPress={() => { setShowExportModal(false); setExportResult(null); }}>
                <X size={20} color={Colors.neutral[500]} strokeWidth={2} />
              </Pressable>
            </View>

            {!exporting && !exportResult && (
              <View style={styles.exportModalBody}>
                <View style={styles.exportInfoBox}>
                  <View style={styles.exportInfoRow}>
                    <FileText size={16} color={Colors.neutral[600]} strokeWidth={2} />
                    <Text style={styles.exportInfoText}>Size: {template.widthInches}×{template.heightInches} inches</Text>
                  </View>
                  <View style={styles.exportInfoRow}>
                    <Layers size={16} color={Colors.neutral[600]} strokeWidth={2} />
                    <Text style={styles.exportInfoText}>Resolution: {dpiInfo.label}</Text>
                  </View>
                  <View style={styles.exportInfoRow}>
                    <Check size={16} color={Colors.success[600]} strokeWidth={2} />
                    <Text style={styles.exportInfoText}>{dpiInfo.description}</Text>
                  </View>
                </View>

                <Pressable style={({ pressed }) => [styles.exportOptionBtn, pressed && styles.btnPressed]} onPress={handleExportPDF}>
                  <View style={styles.exportOptionIcon}>
                    <FileText size={22} color={Colors.primary[600]} strokeWidth={2} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.exportOptionTitle}>Export as PDF</Text>
                    <Text style={styles.exportOptionDesc}>Print-ready {dpiInfo.label} PDF file</Text>
                  </View>
                  <Download size={18} color={Colors.primary[600]} strokeWidth={2} />
                </Pressable>

                <Pressable style={({ pressed }) => [styles.exportOptionBtn, pressed && styles.btnPressed]} onPress={handleExportPNG}>
                  <View style={styles.exportOptionIcon}>
                    <ImageIcon size={22} color={Colors.secondary[600]} strokeWidth={2} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.exportOptionTitle}>Export as PNG</Text>
                    <Text style={styles.exportOptionDesc}>High-resolution {dpiInfo.label} image</Text>
                  </View>
                  <Download size={18} color={Colors.secondary[600]} strokeWidth={2} />
                </Pressable>

                {Platform.OS !== 'web' && (
                  <View style={styles.exportWarning}>
                    <Text style={styles.exportWarningText}>
                      Exporting is currently available on the web version. On mobile, your design is still fully editable and saved.
                    </Text>
                  </View>
                )}
              </View>
            )}

            {exporting && (
              <View style={styles.exportingState}>
                <ActivityIndicator size="large" color={Colors.primary[600]} />
                <Text style={styles.exportingText}>Generating {dpiInfo.label} export...</Text>
                <Text style={styles.exportingHint}>This may take a moment for large designs</Text>
              </View>
            )}

            {exportResult && !exporting && (
              <View style={styles.exportResultState}>
                <View style={[styles.exportResultIcon, exportResult.success ? styles.exportResultSuccess : styles.exportResultError]}>
                  {exportResult.success ? (
                    <Check size={32} color="#fff" strokeWidth={2} />
                  ) : (
                    <X size={32} color="#fff" strokeWidth={2} />
                  )}
                </View>
                <Text style={styles.exportResultTitle}>{exportResult.success ? 'Export Complete' : 'Export Failed'}</Text>
                <Text style={styles.exportResultMessage}>{exportResult.message}</Text>
                <Pressable
                  style={({ pressed }) => [styles.exportResultBtn, pressed && styles.btnPressed]}
                  onPress={() => { setShowExportModal(false); setExportResult(null); }}
                >
                  <Text style={styles.exportResultBtnText}>Done</Text>
                </Pressable>
              </View>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

// ============ Canvas Element Component ============
interface CanvasElementProps {
  element: EditorElement;
  scale: number;
  isSelected: boolean;
  onSelect: () => void;
  onUpdate: (updates: Partial<EditorElement>) => void;
  onUploadImage: () => void;
  canvasWidth: number;
  canvasHeight: number;
}

function CanvasElement({ element, scale, isSelected, onSelect, onUpdate, onUploadImage, canvasWidth, canvasHeight }: CanvasElementProps) {
  const elX = element.x * scale;
  const elY = element.y * scale;
  const elW = element.width * scale;
  const elH = element.height * scale;

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
        onSelect();
      },
      onPanResponderMove: (_, gestureState) => {
        const newXInches = Math.max(0, Math.min(
          (canvasWidth - elW) / scale,
          (gestureState.moveX - 0) / scale + 0
        ));
        // Use the actual element position + delta
        const deltaXInches = gestureState.dx / scale;
        const deltaYInches = gestureState.dy / scale;
        const finalX = Math.max(0, Math.min(
          (canvasWidth / scale) - element.width,
          element.x + deltaXInches
        ));
        const finalY = Math.max(0, Math.min(
          (canvasHeight / scale) - element.height,
          element.y + deltaYInches
        ));
        onUpdate({ x: finalX, y: finalY });
      },
      onPanResponderRelease: () => {},
    })
  ).current;

  const renderContent = () => {
    switch (element.type) {
      case 'text': {
        const fontSize = (element.fontSize || 14) * scale;
        const lines = (element.text || '').split('\n');
        return (
          <View style={{ width: '100%' }}>
            {lines.map((line, i) => (
              <Text
                key={i}
                style={{
                  fontSize,
                  fontFamily: element.fontWeight === 'bold' ? 'Inter-Bold' : 'Inter-Regular',
                  color: element.color || Colors.neutral[900],
                  textAlign: element.textAlign || 'left',
                  lineHeight: fontSize * (element.lineHeight || 1.4),
                }}
                numberOfLines={undefined}
              >
                {line}
              </Text>
            ))}
          </View>
        );
      }
      case 'image': {
        if (element.imageUri && Platform.OS === 'web') {
          // Use Image component for web
          return (
            <View style={{ flex: 1, overflow: 'hidden', borderRadius: (element.borderRadius || 0) * scale }}>
              {renderWebImage(element.imageUri, element.objectFit || 'cover')}
            </View>
          );
        }
        return (
          <View style={styles.imagePlaceholder}>
            <ImageIcon size={Math.min(28, elW * 0.3)} color={Colors.neutral[400]} strokeWidth={2} />
            <Text style={styles.imagePlaceholderText}>Tap to upload</Text>
          </View>
        );
      }
      case 'shape': {
        return (
          <View style={{
            flex: 1,
            backgroundColor: element.fill || Colors.neutral[900],
            borderRadius: element.shapeType === 'circle' ? 9999 : (element.borderRadius || 0) * scale,
          }} />
        );
      }
      case 'divider': {
        return (
          <View style={{
            flex: 1,
            backgroundColor: element.fill || Colors.neutral[900],
          }} />
        );
      }
      default:
        return null;
    }
  };

  return (
    <View
      {...panResponder.panHandlers}
      style={{
        position: 'absolute',
        left: elX,
        top: elY,
        width: elW,
        height: elH,
        justifyContent: 'flex-start',
        alignItems: element.type === 'text'
          ? element.textAlign === 'center' ? 'center' : element.textAlign === 'right' ? 'flex-end' : 'flex-start'
          : 'center',
        borderWidth: isSelected ? 2 : 0,
        borderColor: isSelected ? Colors.primary[500] : 'transparent',
        borderRadius: element.type === 'shape' ? (element.shapeType === 'circle' ? 9999 : (element.borderRadius || 0) * scale) : 0,
        zIndex: element.zIndex,
      }}
    >
      {renderContent()}
      {isSelected && element.type === 'image' && !element.imageUri && (
        <Pressable
          style={styles.uploadOverlay}
          onPress={(e) => {
            e.stopPropagation?.();
            onUploadImage();
          }}
        >
          <ImageIcon size={20} color={Colors.primary[600]} strokeWidth={2} />
          <Text style={styles.uploadOverlayText}>Upload</Text>
        </Pressable>
      )}
      {isSelected && (
        <View style={styles.selectionHandle} pointerEvents="none">
          <View style={styles.handleDot} />
        </View>
      )}
    </View>
  );
}

function renderWebImage(uri: string, objectFit: 'cover' | 'contain') {
  if (Platform.OS !== 'web') return null;
  return (
    <View
      style={{
        flex: 1,
      } as any}
    >
      <View
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundImage: `url(${uri})`,
          backgroundSize: objectFit === 'cover' ? 'cover' : 'contain',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat',
        } as any}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.neutral[100],
  },
  notFound: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.neutral[50],
  },
  notFoundText: {
    fontFamily: 'Inter-SemiBold',
    fontSize: Typography.fontSize.lg,
    color: Colors.neutral[600],
    marginBottom: Spacing.md,
  },
  backBtn: {
    backgroundColor: Colors.primary[600],
    paddingHorizontal: Spacing.lg,
    paddingVertical: 10,
    borderRadius: BORDER_RADIUS.md,
  },
  backBtnText: {
    fontFamily: 'Inter-SemiBold',
    fontSize: Typography.fontSize.base,
    color: '#fff',
  },
  // Top bar
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.xxl + 12,
    paddingBottom: Spacing.sm,
    backgroundColor: Colors.neutral[0],
    borderBottomWidth: 1,
    borderBottomColor: Colors.neutral[200],
  },
  topBarBtn: {
    width: 40,
    height: 40,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: Colors.neutral[100],
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBarCenter: {
    flex: 1,
  },
  topBarTitle: {
    fontFamily: 'Inter-SemiBold',
    fontSize: Typography.fontSize.base,
    color: Colors.neutral[900],
    marginBottom: 2,
  },
  topBarMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  topBarTag: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 999,
  },
  topBarTagText: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 9,
  },
  topBarSize: {
    fontFamily: 'Inter-Regular',
    fontSize: 11,
    color: Colors.neutral[500],
  },
  topBarDpi: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 10,
    color: Colors.success[600],
  },
  topBarExport: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.primary[600],
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
    borderRadius: BORDER_RADIUS.md,
    ...SHADOWS.small,
  },
  topBarExportText: {
    fontFamily: 'Inter-SemiBold',
    fontSize: Typography.fontSize.sm,
    color: '#fff',
  },
  // Canvas
  canvasScroll: {
    flex: 1,
  },
  canvasScrollContent: {
    alignItems: 'center',
    paddingVertical: Spacing.lg,
  },
  horizontalScroll: {
    width: '100%',
  },
  horizontalScrollContent: {
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
  },
  canvas: {
    position: 'relative',
    ...SHADOWS.large,
    borderRadius: 2,
  },
  imagePlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.neutral[200],
    borderWidth: 1,
    borderColor: Colors.neutral[400],
    borderStyle: 'dashed',
    gap: 4,
  },
  imagePlaceholderText: {
    fontFamily: 'Inter-Regular',
    fontSize: 10,
    color: Colors.neutral[500],
  },
  uploadOverlay: {
    position: 'absolute',
    bottom: -4,
    right: -4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.primary[600],
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    zIndex: 100,
  },
  uploadOverlayText: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 9,
    color: '#fff',
  },
  selectionHandle: {
    position: 'absolute',
    top: -6,
    left: -6,
  },
  handleDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.primary[500],
    borderWidth: 2,
    borderColor: '#fff',
  },
  // Zoom bar
  zoomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: 8,
    backgroundColor: Colors.neutral[0],
    borderTopWidth: 1,
    borderTopColor: Colors.neutral[200],
  },
  zoomBtn: {
    width: 32,
    height: 32,
    borderRadius: BORDER_RADIUS.sm,
    backgroundColor: Colors.neutral[100],
    alignItems: 'center',
    justifyContent: 'center',
  },
  zoomLabel: {
    fontFamily: 'Inter-SemiBold',
    fontSize: Typography.fontSize.sm,
    color: Colors.neutral[700],
    minWidth: 40,
    textAlign: 'center',
  },
  zoomDivider: {
    width: 1,
    height: 20,
    backgroundColor: Colors.neutral[200],
    marginHorizontal: Spacing.xs,
  },
  aiBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.primary[50],
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: BORDER_RADIUS.md,
    marginLeft: 'auto',
  },
  aiBtnText: {
    fontFamily: 'Inter-SemiBold',
    fontSize: Typography.fontSize.sm,
    color: Colors.primary[600],
  },
  // Bottom toolbar
  bottomBar: {
    backgroundColor: Colors.neutral[0],
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.neutral[200],
  },
  addSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    flexWrap: 'wrap',
  },
  sectionLabel: {
    fontFamily: 'Inter-SemiBold',
    fontSize: Typography.fontSize.sm,
    color: Colors.neutral[600],
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.primary[50],
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: BORDER_RADIUS.md,
  },
  addBtnText: {
    fontFamily: 'Inter-SemiBold',
    fontSize: Typography.fontSize.sm,
    color: Colors.primary[600],
  },
  propertiesSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    flexWrap: 'wrap',
    marginTop: Spacing.sm,
  },
  propsDivider: {
    width: '100%',
    height: 1,
    backgroundColor: Colors.neutral[200],
    marginBottom: 4,
  },
  propsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  propBtn: {
    width: 30,
    height: 30,
    borderRadius: BORDER_RADIUS.sm,
    backgroundColor: Colors.neutral[100],
    alignItems: 'center',
    justifyContent: 'center',
  },
  propBtnActive: {
    backgroundColor: Colors.primary[600],
  },
  deleteBtn: {
    backgroundColor: Colors.error[50],
  },
  colorScroll: {
    flexDirection: 'row',
    maxHeight: 32,
  },
  colorSwatch: {
    width: 24,
    height: 24,
    borderRadius: 6,
    marginRight: 4,
    borderWidth: 1,
    borderColor: Colors.neutral[300],
  },
  colorSwatchActive: {
    borderWidth: 2,
    borderColor: Colors.primary[600],
  },
  fontSizeScroll: {
    flexDirection: 'row',
    maxHeight: 32,
  },
  fontSizeBtn: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: BORDER_RADIUS.sm,
    backgroundColor: Colors.neutral[100],
    marginRight: 4,
  },
  fontSizeBtnActive: {
    backgroundColor: Colors.primary[600],
  },
  fontSizeText: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 11,
    color: Colors.neutral[600],
  },
  fontSizeTextActive: {
    color: '#fff',
  },
  uploadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.primary[50],
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: BORDER_RADIUS.md,
  },
  uploadBtnText: {
    fontFamily: 'Inter-SemiBold',
    fontSize: Typography.fontSize.sm,
    color: Colors.primary[600],
  },
  btnPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.97 }],
  },
  cardPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
  // Modal shared
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.neutral[100],
    alignItems: 'center',
    justifyContent: 'center',
  },
  // AI Panel
  aiPanel: {
    backgroundColor: Colors.neutral[0],
    borderTopLeftRadius: BORDER_RADIUS.xl,
    borderTopRightRadius: BORDER_RADIUS.xl,
    maxHeight: screenHeight * 0.85,
  },
  aiPanelHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.neutral[200],
  },
  aiPanelTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  aiIconWrap: {
    width: 40,
    height: 40,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: Colors.primary[50],
    alignItems: 'center',
    justifyContent: 'center',
  },
  aiPanelTitle: {
    fontFamily: 'Inter-Bold',
    fontSize: Typography.fontSize.md,
    color: Colors.neutral[900],
  },
  aiPanelSubtitle: {
    fontFamily: 'Inter-Regular',
    fontSize: Typography.fontSize.sm,
    color: Colors.neutral[500],
  },
  aiPanelBody: {
    padding: Spacing.lg,
  },
  aiSectionLabel: {
    fontFamily: 'Inter-Bold',
    fontSize: Typography.fontSize.base,
    color: Colors.neutral[900],
    marginBottom: 2,
  },
  aiSectionHint: {
    fontFamily: 'Inter-Regular',
    fontSize: Typography.fontSize.sm,
    color: Colors.neutral[400],
    marginBottom: Spacing.sm,
  },
  headlineGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  headlineCard: {
    backgroundColor: Colors.primary[50],
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: Colors.primary[100],
  },
  headlineText: {
    fontFamily: 'Inter-SemiBold',
    fontSize: Typography.fontSize.sm,
    color: Colors.primary[700],
  },
  suggestionList: {
    gap: Spacing.sm,
    marginTop: Spacing.sm,
  },
  suggestionCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.sm,
    backgroundColor: Colors.neutral[50],
    borderRadius: BORDER_RADIUS.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.neutral[200],
  },
  suggestionIconWrap: {
    width: 32,
    height: 32,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: Colors.primary[50],
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  suggestionText: {
    fontFamily: 'Inter-Regular',
    fontSize: Typography.fontSize.sm,
    color: Colors.neutral[800],
    lineHeight: 1.5,
    marginBottom: 4,
  },
  suggestionContext: {
    fontFamily: 'Inter-Regular',
    fontSize: 10,
    color: Colors.neutral[400],
  },
  aiInfoBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: Colors.primary[50],
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    marginTop: Spacing.lg,
  },
  aiInfoText: {
    flex: 1,
    fontFamily: 'Inter-Regular',
    fontSize: Typography.fontSize.sm,
    color: Colors.primary[700],
    lineHeight: 1.5,
  },
  // Export Modal
  exportModal: {
    backgroundColor: Colors.neutral[0],
    borderRadius: BORDER_RADIUS.xl,
    margin: Spacing.lg,
    alignSelf: 'center',
    width: Math.min(440, screenWidth - Spacing.lg * 2),
    maxHeight: screenHeight * 0.8,
    ...SHADOWS.large,
  },
  exportModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.neutral[200],
  },
  exportModalTitle: {
    fontFamily: 'Inter-Bold',
    fontSize: Typography.fontSize.lg,
    color: Colors.neutral[900],
  },
  exportModalBody: {
    padding: Spacing.lg,
  },
  exportInfoBox: {
    backgroundColor: Colors.neutral[50],
    borderRadius: BORDER_RADIUS.lg,
    padding: Spacing.md,
    marginBottom: Spacing.lg,
    gap: 8,
  },
  exportInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  exportInfoText: {
    fontFamily: 'Inter-Regular',
    fontSize: Typography.fontSize.sm,
    color: Colors.neutral[700],
    flex: 1,
  },
  exportOptionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.neutral[50],
    borderRadius: BORDER_RADIUS.lg,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.neutral[200],
  },
  exportOptionIcon: {
    width: 44,
    height: 44,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: Colors.primary[50],
    alignItems: 'center',
    justifyContent: 'center',
  },
  exportOptionTitle: {
    fontFamily: 'Inter-SemiBold',
    fontSize: Typography.fontSize.base,
    color: Colors.neutral[900],
    marginBottom: 2,
  },
  exportOptionDesc: {
    fontFamily: 'Inter-Regular',
    fontSize: Typography.fontSize.sm,
    color: Colors.neutral[500],
  },
  exportWarning: {
    backgroundColor: Colors.warning[50],
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    marginTop: Spacing.md,
  },
  exportWarningText: {
    fontFamily: 'Inter-Regular',
    fontSize: Typography.fontSize.sm,
    color: Colors.warning[700],
    lineHeight: 1.5,
  },
  exportingState: {
    padding: Spacing.xxl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  exportingText: {
    fontFamily: 'Inter-SemiBold',
    fontSize: Typography.fontSize.md,
    color: Colors.neutral[700],
    marginTop: Spacing.md,
  },
  exportingHint: {
    fontFamily: 'Inter-Regular',
    fontSize: Typography.fontSize.sm,
    color: Colors.neutral[400],
    marginTop: 4,
  },
  exportResultState: {
    padding: Spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  exportResultIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.md,
  },
  exportResultSuccess: {
    backgroundColor: Colors.success[500],
  },
  exportResultError: {
    backgroundColor: Colors.error[500],
  },
  exportResultTitle: {
    fontFamily: 'Inter-Bold',
    fontSize: Typography.fontSize.lg,
    color: Colors.neutral[900],
    marginBottom: 4,
  },
  exportResultMessage: {
    fontFamily: 'Inter-Regular',
    fontSize: Typography.fontSize.sm,
    color: Colors.neutral[500],
    textAlign: 'center',
    lineHeight: 1.5,
    marginBottom: Spacing.lg,
  },
  exportResultBtn: {
    backgroundColor: Colors.primary[600],
    paddingHorizontal: Spacing.xl,
    paddingVertical: 12,
    borderRadius: BORDER_RADIUS.md,
  },
  exportResultBtnText: {
    fontFamily: 'Inter-SemiBold',
    fontSize: Typography.fontSize.base,
    color: '#fff',
  },
});
