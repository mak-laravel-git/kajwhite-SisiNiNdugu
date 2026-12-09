import type { ReactNode } from 'react';
import {
    Tabs as ShadcnTabs,
    TabsContent,
    TabsList,
    TabsTrigger,
} from '@/components/ui/tabs';
import { cn } from '@/lib/utils';

interface TabsProps {
    tabs: {
        label: string;
        value: string;
        content: ReactNode;
        badge?: number;
    }[];
    defaultValue?: string;
    className?: string;
}

export function Tabs({ tabs, defaultValue, className }: TabsProps) {
    return (
        <ShadcnTabs
            defaultValue={defaultValue ?? tabs[0]?.value}
            className={className}
        >
            <div className="overflow-x-auto">
                <TabsList className="h-auto w-max justify-start gap-1 rounded-none border-b border-sage/70 bg-transparent p-0">
                    {tabs.map((tab) => (
                        <TabsTrigger
                            key={tab.value}
                            value={tab.value}
                            className={cn(
                                'flex-none rounded-none border-0 border-b-2 border-transparent px-4 py-2.5 text-sm font-medium text-ink/60 shadow-none',
                                'hover:text-brand data-[state=active]:border-brand data-[state=active]:bg-transparent data-[state=active]:text-brand data-[state=active]:shadow-none',
                            )}
                        >
                            {tab.label}
                            {tab.badge !== undefined && tab.badge > 0 && (
                                <span className="ml-2 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-sage px-1.5 text-xs font-semibold text-brand">
                                    {tab.badge}
                                </span>
                            )}
                        </TabsTrigger>
                    ))}
                </TabsList>
            </div>
            {tabs.map((tab) => (
                <TabsContent key={tab.value} value={tab.value} className="pt-5">
                    {tab.content}
                </TabsContent>
            ))}
        </ShadcnTabs>
    );
}
