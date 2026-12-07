import {
    CheckCircle2,
    Code2,
    Compass,
    Crosshair,
    Database,
    Eye,
    Flag,
    Github,
    Globe,
    Headset,
    Instagram,
    Laptop,
    Layers,
    Lightbulb,
    Linkedin,
    MessageCircle,
    PencilRuler,
    Puzzle,
    Rocket,
    Search,
    Shield,
    ShieldCheck,
    Smartphone,
    Sparkles,
    Target,
    TrendingUp,
    Wrench,
    Youtube,
} from 'lucide-react';
import type {
    MissionIconKey,
    ServiceIconKey,
    SocialPlatform,
    VisionIconKey,
    WorkProcessIconKey,
} from '@/types/cms';

interface IconProps {
    size?: number;
    className?: string;
}

export function ServiceIcon({
    icon,
    size = 24,
    className,
}: IconProps & { icon: ServiceIconKey }) {
    const props = { size, className, 'aria-hidden': true as const };

    switch (icon) {
        case 'lightbulb':
            return <Lightbulb {...props} />;
        case 'code':
            return <Code2 {...props} />;
        case 'smartphone':
            return <Smartphone {...props} />;
        case 'puzzle':
            return <Puzzle {...props} />;
        case 'chart_line':
            return <TrendingUp {...props} />;
        case 'headset':
            return <Headset {...props} />;
        case 'shield':
            return <Shield {...props} />;
        case 'layers':
            return <Layers {...props} />;
        case 'database':
            return <Database {...props} />;
        case 'globe':
            return <Globe {...props} />;
    }
}

export function WorkProcessIcon({
    icon,
    size = 24,
    className,
}: IconProps & { icon: WorkProcessIconKey }) {
    const props = { size, className, 'aria-hidden': true as const };

    switch (icon) {
        case 'search':
            return <Search {...props} />;
        case 'pencil_ruler':
            return <PencilRuler {...props} />;
        case 'laptop_code':
            return <Laptop {...props} />;
        case 'shield_check':
            return <ShieldCheck {...props} />;
        case 'rocket':
            return <Rocket {...props} />;
        case 'compass':
            return <Compass {...props} />;
        case 'wrench':
            return <Wrench {...props} />;
        case 'check_circle':
            return <CheckCircle2 {...props} />;
    }
}

export function VisionIcon({
    icon,
    size = 26,
    className,
}: IconProps & { icon: VisionIconKey }) {
    const props = { size, className, 'aria-hidden': true as const };

    switch (icon) {
        case 'eye':
            return <Eye {...props} />;
        case 'compass':
            return <Compass {...props} />;
        case 'sparkles':
            return <Sparkles {...props} />;
    }
}

export function MissionIcon({
    icon,
    size = 26,
    className,
}: IconProps & { icon: MissionIconKey }) {
    const props = { size, className, 'aria-hidden': true as const };

    switch (icon) {
        case 'bullseye':
            return <Crosshair {...props} />;
        case 'target':
            return <Target {...props} />;
        case 'flag':
            return <Flag {...props} />;
        case 'check_circle':
            return <CheckCircle2 {...props} />;
    }
}

export function SocialIcon({
    platform,
    size = 15,
    className,
}: IconProps & { platform: SocialPlatform }) {
    const props = { size, className, 'aria-hidden': true as const };

    switch (platform) {
        case 'linkedin':
            return <Linkedin {...props} />;
        case 'instagram':
            return <Instagram {...props} />;
        case 'github':
            return <Github {...props} />;
        case 'whatsapp':
            return <MessageCircle {...props} />;
        case 'youtube':
            return <Youtube {...props} />;
        case 'x':
            return (
                <svg
                    width={size}
                    height={size}
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    className={className}
                    aria-hidden="true"
                >
                    <path d="M18.244 2H21.5l-7.11 8.126L22.75 22h-6.544l-5.125-6.702L5.217 22H1.96l7.606-8.693L1.5 2h6.71l4.633 6.124L18.244 2Zm-1.142 18h1.804L7.23 3.896H5.295L17.102 20Z" />
                </svg>
            );
        case 'website':
            return <Globe {...props} />;
    }
}
