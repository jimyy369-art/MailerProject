export type TemplateCategory = 'political' | 'mass-mailer' | 'postcard' | 'real-estate';

export type ElementType = 'text' | 'image' | 'shape' | 'divider';

export interface EditorElement {
  id: string;
  type: ElementType;
  x: number;
  y: number;
  width: number;
  height: number;
  // text
  text?: string;
  fontSize?: number;
  fontWeight?: 'normal' | 'bold';
  color?: string;
  fontFamily?: string;
  textAlign?: 'left' | 'center' | 'right';
  lineHeight?: number;
  // image
  imageUri?: string;
  objectFit?: 'cover' | 'contain';
  // shape
  shapeType?: 'rect' | 'circle';
  fill?: string;
  borderRadius?: number;
  // z-index
  zIndex: number;
}

export interface Template {
  id: string;
  category: TemplateCategory;
  name: string;
  description: string;
  // canvas dimensions in inches
  widthInches: number;
  heightInches: number;
  // preview thumbnail (gradient or color)
  thumbColors: string[];
  // background
  bgColor: string;
  elements: EditorElement[];
  // AI hint context
  aiContext: string;
}

export type PrintSize = {
  id: string;
  label: string;
  widthInches: number;
  heightInches: number;
  description: string;
};

export const PRINT_SIZES: PrintSize[] = [
  { id: 'letter', label: 'Letter (8.5×11")', widthInches: 8.5, heightInches: 11, description: 'Standard US Letter' },
  { id: 'postcard-4x6', label: 'Postcard 4×6"', widthInches: 4, heightInches: 6, description: 'Standard postcard' },
  { id: 'postcard-5x7', label: 'Postcard 5×7"', widthInches: 5, heightInches: 7, description: 'Large postcard' },
  { id: 'postcard-6x9', label: 'Postcard 6×9"', widthInches: 6, heightInches: 9, description: 'Jumbo postcard' },
  { id: 'postcard-6x11', label: 'Postcard 6×11"', widthInches: 6, heightInches: 11, description: 'Max postcard size' },
];

export const CATEGORY_INFO: Record<TemplateCategory, { label: string; description: string; icon: string; color: string }> = {
  political: { label: 'Political', description: 'Campaign mailers, candidate flyers, and GOTV postcards', icon: 'landmark', color: '#1e40af' },
  'mass-mailer': { label: 'Mass Mailer', description: 'Promotional flyers, sales announcements, and business mailers', icon: 'mail', color: '#0e7490' },
  postcard: { label: 'Postcard', description: 'General-purpose postcards for any occasion', icon: 'image', color: '#c2410c' },
  'real-estate': { label: 'Real Estate', description: 'Just-listed, open house, and agent promotion postcards', icon: 'home', color: '#15803d' },
};
