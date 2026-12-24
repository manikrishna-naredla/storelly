export type DesignFontFamily =
  | 'inter'
  | 'poppins'
  | 'plus_jakarta'
  | 'outfit'
  | 'playfair';

export type DesignButtonStyle = 'rounded' | 'pill' | 'sharp';

export type DesignCardRadius = 'none' | 'md' | 'lg' | 'xl' | '2xl';

export type DesignCardShadow = 'none' | 'soft' | 'medium' | 'elevated';

export type DesignSpacing = 'compact' | 'comfortable' | 'spacious';

export type DesignLayoutStyle = 'grid' | 'list' | 'carousel';

export type DesignBannerPattern =
  | 'none'
  | 'dots'
  | 'grid'
  | 'rings'
  | 'diagonal'
  | 'waves';

export type DesignCategoryKey =
  | 'boutique'
  | 'restaurant'
  | 'photography'
  | 'wedding'
  | 'real_estate'
  | 'education'
  | 'digital_products'
  | 'freelancer'
  | 'printing_agency'
  | 'leader_trust'
  | 'retail';

export interface DesignBannerComposition {
  id: string;
  name: string;
  mood: string;
  gradientFrom: string;
  gradientVia?: string;
  gradientTo: string;
  angle: number; // degrees, e.g., 135
  orb1Color: string;
  orb2Color: string;
  pattern: DesignBannerPattern;
  textColor: string;
  accentColor: string;
}

export interface DesignStudioConfig {
  themeName?: string;
  categoryKey?: DesignCategoryKey;
  primaryColor: string;
  secondaryColor: string;
  backgroundMode?: 'solid' | 'gradient' | 'image';
  backgroundColor: string;
  backgroundGradient?: string;
  backgroundImage?: string;
  backgroundOverlayOpacity?: number; // 0 to 85 (%)
  surfaceColor: string;
  textColor: string;
  mutedTextColor: string;
  fontFamily: DesignFontFamily;
  buttonStyle: DesignButtonStyle;
  cardRadius: DesignCardRadius;
  cardShadow: DesignCardShadow;
  spacing: DesignSpacing;
  layoutStyle: DesignLayoutStyle;
  heroBannerImage?: string;
  heroBannerComposition?: DesignBannerComposition;
  appliedByAi?: boolean;
  updatedAt?: number;
}

export interface AiThemeSuggestion {
  id: string;
  name: string;
  rationale: string;
  primaryColor: string;
  secondaryColor: string;
  backgroundColor: string;
  backgroundGradient: string;
  surfaceColor: string;
  textColor: string;
  mutedTextColor: string;
  fontFamily: DesignFontFamily;
  buttonStyle: DesignButtonStyle;
  cardRadius: DesignCardRadius;
  cardShadow: DesignCardShadow;
  spacing: DesignSpacing;
  layoutStyle: DesignLayoutStyle;
}
