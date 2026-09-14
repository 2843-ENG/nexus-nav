import React from 'react';
import * as Icons from 'lucide-react';

interface IconRendererProps {
  name: string;
  className?: string;
  size?: number;
}

export const IconRenderer: React.FC<IconRendererProps> = ({ name, className = 'w-4 h-4', size }) => {
  // Try exact match or match from Lucide
  const IconComponent = (Icons as Record<string, React.ElementType>)[name] || Icons.Folder;
  return <IconComponent className={className} size={size} />;
};

export const AVAILABLE_CATEGORY_ICONS = [
  'Star',
  'Sparkles',
  'Code2',
  'Palette',
  'Briefcase',
  'Coffee',
  'Bookmark',
  'Compass',
  'Cpu',
  'Folder',
  'Globe',
  'Headphones',
  'LayoutGrid',
  'Library',
  'MessageSquare',
  'Monitor',
  'Music',
  'Newspaper',
  'Rocket',
  'Search',
  'Shield',
  'Terminal',
  'Wrench',
  'Zap',
];
