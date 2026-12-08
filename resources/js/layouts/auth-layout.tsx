import AuthLayoutTemplate from '@/layouts/auth/auth-simple-layout';
import type { AuthLayoutProps } from '@/types';

export default function AuthLayout({
    title = '',
    titleKey,
    description = '',
    descriptionKey,
    children,
}: AuthLayoutProps) {
    return (
        <AuthLayoutTemplate
            title={title}
            titleKey={titleKey}
            description={description}
            descriptionKey={descriptionKey}
        >
            {children}
        </AuthLayoutTemplate>
    );
}
