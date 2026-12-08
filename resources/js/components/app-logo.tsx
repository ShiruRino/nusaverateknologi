export default function AppLogo() {
    return (
        <div className="flex items-center gap-2.5">
            <div className="hidden size-8 shrink-0 items-center overflow-hidden rounded-xl border border-border/70 bg-white p-0.5 shadow-2xs group-data-[collapsible=icon]:flex dark:bg-[#0e1525]">
                <img
                    src="/images/public/nusavera-header-v9.png"
                    alt="Nusavera"
                    className="h-6 w-auto max-w-none object-left"
                />
            </div>

            <div className="flex items-center gap-2 group-data-[collapsible=icon]:hidden">
                <img
                    src="/images/public/nusavera-header-v9.png"
                    alt="Nusavera Teknologi"
                    className="h-8 w-auto max-w-[152px] object-contain"
                />
                <span className="rounded-md bg-accent px-1.5 py-0.5 text-[10px] font-semibold tracking-wider text-accent-foreground uppercase">
                    CMS
                </span>
            </div>
        </div>
    );
}
