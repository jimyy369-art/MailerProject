import { View, StyleSheet } from 'react-native';
import { Template, EditorElement } from '@/types';
import { Colors } from '@/constants/theme';

interface TemplatePreviewProps {
  template: Template;
  elements?: EditorElement[];
  width: number;
  height: number;
}

export function TemplatePreview({ template, elements, width, height }: TemplatePreviewProps) {
  const els = elements || template.elements;
  const scaleX = width / template.widthInches;
  const scaleY = height / template.heightInches;
  const scale = Math.min(scaleX, scaleY);
  const actualWidth = template.widthInches * scale;
  const actualHeight = template.heightInches * scale;

  const sorted = [...els].sort((a, b) => a.zIndex - b.zIndex);

  return (
    <View style={[styles.container, { width: actualWidth, height: actualHeight, backgroundColor: template.bgColor }]}>
      {sorted.map((el) => {
        const elX = el.x * scale;
        const elY = el.y * scale;
        const elW = el.width * scale;
        const elH = el.height * scale;

        switch (el.type) {
          case 'text':
            return (
              <View
                key={el.id}
                style={{
                  position: 'absolute',
                  left: elX,
                  top: elY,
                  width: elW,
                  height: elH,
                  justifyContent: 'flex-start',
                  alignItems: el.textAlign === 'center' ? 'center' : el.textAlign === 'right' ? 'flex-end' : 'flex-start',
                }}
              >
                <TemplateText el={el} scale={scale} />
              </View>
            );
          case 'image':
            return (
              <View
                key={el.id}
                style={{
                  position: 'absolute',
                  left: elX,
                  top: elY,
                  width: elW,
                  height: elH,
                  backgroundColor: Colors.neutral[200],
                  borderRadius: (el.borderRadius || 0) * scale,
                  overflow: 'hidden',
                  borderWidth: el.imageUri ? 0 : 1,
                  borderColor: Colors.neutral[400],
                  borderStyle: 'dashed',
                }}
              >
                {el.imageUri ? (
                  <View style={{ flex: 1, backgroundColor: Colors.neutral[300] }} />
                ) : null}
              </View>
            );
          case 'shape':
            return (
              <View
                key={el.id}
                style={{
                  position: 'absolute',
                  left: elX,
                  top: elY,
                  width: elW,
                  height: elH,
                  backgroundColor: el.fill || Colors.neutral[900],
                  borderRadius: el.shapeType === 'circle' ? 9999 : (el.borderRadius || 0) * scale,
                }}
              />
            );
          case 'divider':
            return (
              <View
                key={el.id}
                style={{
                  position: 'absolute',
                  left: elX,
                  top: elY,
                  width: elW,
                  height: Math.max(1, (el.height || 2) * scale),
                  backgroundColor: el.fill || Colors.neutral[900],
                }}
              />
            );
          default:
            return null;
        }
      })}
    </View>
  );
}

function TemplateText({ el, scale }: { el: EditorElement; scale: number }) {
  const { Text } = require('react-native');
  const fontSize = (el.fontSize || 14) * scale;
  const lines = (el.text || '').split('\n');

  return (
    <View style={{ width: '100%' }}>
      {lines.map((line, i) => (
        <Text
          key={i}
          style={{
            fontSize,
            fontFamily: el.fontWeight === 'bold' ? 'Inter-Bold' : 'Inter-Regular',
            color: el.color || Colors.neutral[900],
            textAlign: el.textAlign || 'left',
            lineHeight: fontSize * (el.lineHeight || 1.4),
          }}
          numberOfLines={2}
        >
          {line}
        </Text>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    overflow: 'hidden',
  },
});
