export type ServiceIconKey =
    | 'lightbulb'
    | 'code'
    | 'smartphone'
    | 'puzzle'
    | 'chart_line'
    | 'headset'
    | 'shield'
    | 'layers'
    | 'database'
    | 'globe';

export type WorkProcessIconKey =
    | 'search'
    | 'pencil_ruler'
    | 'laptop_code'
    | 'shield_check'
    | 'rocket'
    | 'compass'
    | 'wrench'
    | 'check_circle';

export type VisionIconKey = 'eye' | 'compass' | 'sparkles';

export type MissionIconKey = 'bullseye' | 'target' | 'flag' | 'check_circle';

export type SocialPlatform =
    | 'linkedin'
    | 'instagram'
    | 'github'
    | 'whatsapp'
    | 'youtube'
    | 'x'
    | 'website';

export interface CtaLink {
    label: string;
    url: string;
}

export interface HeroSlideItem {
    id: string;
    is_active: boolean;
    eyebrow: string;
    title: string;
    title_highlight: string | null;
    subtitle: string;
    background_media_id?: number | null;
    background_url: string;
    background_alt: string;
    primary_cta: CtaLink | null;
    secondary_cta: CtaLink | null;
}

export interface HeroCarouselData {
    slides: HeroSlideItem[];
    autoplay_ms: number;
    show_code_panel: boolean;
    location_badge_label: string | null;
    location_badge_url: string | null;
    coordinate_lat?: string;
    coordinate_lng?: string;
    explore_label?: string;
    explore_url?: string;
}

export interface ServiceItem {
    id: string;
    is_active: boolean;
    icon: ServiceIconKey;
    title: string;
    description: string;
}

export interface ServicesData {
    title: string;
    title_highlight: string | null;
    description: string | null;
    items: ServiceItem[];
}

export interface WorkProcessItem {
    id: string;
    is_active: boolean;
    icon: WorkProcessIconKey;
    title: string;
    description: string;
}

export interface WorkProcessData {
    title: string;
    title_highlight: string | null;
    description: string | null;
    items: WorkProcessItem[];
}

export interface TechStackItem {
    id: string;
    is_active: boolean;
    name: string;
    icon_media_id?: number | null;
    icon_url: string;
    icon_alt: string;
}

export interface TechStackData {
    title: string;
    title_highlight: string | null;
    description: string | null;
    items: TechStackItem[];
}

export interface PortfolioProductItem {
    id: string;
    is_active: boolean;
    category: string;
    title: string;
    description: string;
    thumbnail_media_id?: number | null;
    thumbnail_url?: string | null;
    thumbnail_alt?: string | null;
    url: string | null;
}

export interface PortfolioProductsData {
    title: string;
    title_highlight: string | null;
    description: string | null;
    subheading: string | null;
    items: PortfolioProductItem[];
}

export interface ClientItem {
    id: string;
    is_active: boolean;
    name: string;
    logo_media_id?: number | null;
    logo_url: string;
    logo_alt: string;
    url: string | null;
}

export interface ClientsData {
    title: string;
    title_highlight: string | null;
    description: string | null;
    items: ClientItem[];
}

export interface AdvantageItem {
    id: string;
    is_active: boolean;
    title: string;
    description: string;
}

export interface AdvantagesData {
    title: string;
    title_highlight: string | null;
    description: string | null;
    items: AdvantageItem[];
}

export interface CtaData {
    heading: string;
    description: string | null;
    button_label: string;
    button_url: string;
}

export interface AboutHeroData {
    title: string;
    subtitle: string;
    background_media_id?: number | null;
    background_url: string;
    background_alt: string;
}

export interface StudioIntroData {
    section_title: string;
    section_title_highlight: string | null;
    section_description: string | null;
    intro_heading: string;
    intro_highlight: string | null;
    body_html: string;
    image_media_id?: number | null;
    image_url: string;
    image_alt: string;
}

export interface MissionItem {
    id: string;
    is_active: boolean;
    text_html: string;
}

export interface VisionMissionData {
    title: string;
    title_highlight: string | null;
    description: string | null;
    vision_title: string;
    vision_icon: VisionIconKey;
    vision_text: string;
    mission_title: string;
    mission_icon: MissionIconKey;
    mission_items: MissionItem[];
}

export interface CompanyValueItem {
    id: string;
    is_active: boolean;
    label: string;
    description: string;
}

export interface CompanyValuePhoto {
    id: string;
    is_active: boolean;
    media_id?: number | null;
    url: string;
    alt: string;
}

export interface CompanyValuesData {
    title: string;
    title_highlight: string | null;
    description: string | null;
    items: CompanyValueItem[];
    photos: CompanyValuePhoto[];
}

export interface ContactSectionData {
    front_title: string;
    focus_label: string;
    focus_text: string;
    open_form_label: string;
    form_title: string;
    submit_label: string;
    form_note: string | null;
    show_map: boolean;
}

export interface TextImageData {
    heading: string;
    heading_highlight: string | null;
    body_html: string;
    media_id?: number | null;
    media_url?: string | null;
    media_alt?: string | null;
    cta: CtaLink | null;
}

export type SectionEnvelope =
    | {
          id: string;
          type: 'hero_carousel';
          layout: 'legacy_split' | 'centered_banner';
          is_visible: boolean;
          data: HeroCarouselData;
      }
    | {
          id: string;
          type: 'services';
          layout: 'grid_3' | 'grid_2';
          is_visible: boolean;
          data: ServicesData;
      }
    | {
          id: string;
          type: 'work_process';
          layout: 'grid_3' | 'horizontal_steps';
          is_visible: boolean;
          data: WorkProcessData;
      }
    | {
          id: string;
          type: 'tech_stack';
          layout: 'chip_wrap' | 'grid_compact';
          is_visible: boolean;
          data: TechStackData;
      }
    | {
          id: string;
          type: 'portfolio_products';
          layout: 'two_col_cards' | 'three_col_cards';
          is_visible: boolean;
          data: PortfolioProductsData;
      }
    | {
          id: string;
          type: 'clients';
          layout: 'logo_grid_4' | 'logo_grid_3';
          is_visible: boolean;
          data: ClientsData;
      }
    | {
          id: string;
          type: 'advantages';
          layout: 'grid_3' | 'grid_2';
          is_visible: boolean;
          data: AdvantagesData;
      }
    | {
          id: string;
          type: 'cta';
          layout: 'banner_left' | 'banner_centered';
          is_visible: boolean;
          data: CtaData;
      }
    | {
          id: string;
          type: 'about_hero';
          layout: 'fixed_right_split' | 'top_banner';
          is_visible: boolean;
          data: AboutHeroData;
      }
    | {
          id: string;
          type: 'studio_intro';
          layout: 'image_left_text_right' | 'text_left_image_right';
          is_visible: boolean;
          data: StudioIntroData;
      }
    | {
          id: string;
          type: 'vision_mission';
          layout: 'two_col_equal' | 'stacked';
          is_visible: boolean;
          data: VisionMissionData;
      }
    | {
          id: string;
          type: 'company_values';
          layout: 'list_left_photos_right' | 'list_only';
          is_visible: boolean;
          data: CompanyValuesData;
      }
    | {
          id: string;
          type: 'contact';
          layout: 'flip_card_with_map' | 'split_card_and_map';
          is_visible: boolean;
          data: ContactSectionData;
      }
    | {
          id: string;
          type: 'text_image';
          layout: 'image_left' | 'image_right' | 'text_only';
          is_visible: boolean;
          data: TextImageData;
      };

export interface PageSeoData {
    title: string;
    description: string;
}

export interface PageDocumentData {
    schema_version: number;
    seo: PageSeoData;
    page_subtitle: string;
    sections: SectionEnvelope[];
}

export interface SocialLinkItem {
    id: string;
    platform: SocialPlatform;
    label: string;
    url: string;
    is_active: boolean;
}

export interface SiteSettingsData {
    schema_version: number;
    branding: {
        site_name: string;
        header_write_label: string;
        header_cta_label: string;
        copyright_text: string;
        logo_media_id?: number | null;
        logo_url: string;
        logo_alt: string;
    };
    contact: {
        email: string;
        phone_or_whatsapp: string | null;
        studio_address: string;
        google_maps_url: string;
    };
    map: {
        latitude: number;
        longitude: number;
        zoom: number;
        popup_text: string;
        marker_media_id?: number | null;
        marker_url: string;
        marker_alt: string;
    };
    social_links: SocialLinkItem[];
}

export interface PreviewMeta {
    pageKey: 'home' | 'about' | 'contact';
    pageTitle: string;
    editUrl: string;
    pagesUrl: string;
    draftUpdatedAt: string | null;
    draftUpdatedBy: string | null;
    previewRoutes: {
        home: string;
        about: string;
        contact: string;
    };
}

export interface PublicPageProps {
    siteSettings?: SiteSettingsData;
    page?: PageDocumentData;
    isPreview?: boolean;
    previewMeta?: PreviewMeta | null;
}
