import React from 'react';
import * as Icons from 'lucide-react';

interface IconRendererProps {
  name: string;
  className?: string;
  size?: number;
}

export const IconRenderer: React.FC<IconRendererProps> = ({ name, className = 'w-4 h-4', size }) => {
  if (!name) {
    return <Icons.Folder className={className} size={size} />;
  }

  // 1. Direct match
  const iconsMap = Icons as unknown as Record<string, React.ElementType>;
  let IconComponent = iconsMap[name];

  // 2. Capitalized match (e.g., "folder" -> "Folder", "globe" -> "Globe")
  if (!IconComponent && typeof name === 'string' && name.length > 0) {
    const capitalized = name.charAt(0).toUpperCase() + name.slice(1);
    IconComponent = iconsMap[capitalized];
  }

  // 3. Case-insensitive search across available icons
  if (!IconComponent && typeof name === 'string') {
    const lower = name.toLowerCase();
    const matchedKey = Object.keys(Icons).find((k) => k.toLowerCase() === lower);
    if (matchedKey) {
      IconComponent = iconsMap[matchedKey];
    }
  }

  // Fallback icon
  const FinalIcon = IconComponent || Icons.Folder;
  return <FinalIcon className={className} size={size} />;
};

export interface IconMeta {
  name: string;
  label: string;
}

export const CATEGORY_ICON_LIST: IconMeta[] = [
  { name: 'Star', label: '常用推荐' },
  { name: 'Folder', label: '文件夹' },
  { name: 'Sparkles', label: '人工智能' },
  { name: 'Code2', label: '开发编程' },
  { name: 'Terminal', label: '命令行端' },
  { name: 'Cpu', label: '数码硬件' },
  { name: 'Globe', label: '全球网络' },
  { name: 'Palette', label: '设计美工' },
  { name: 'Briefcase', label: '效率办公' },
  { name: 'Coffee', label: '休闲摸鱼' },
  { name: 'Bookmark', label: '常用书签' },
  { name: 'Compass', label: '探索发现' },
  { name: 'LayoutGrid', label: '综合导航' },
  { name: 'Library', label: '资料知识' },
  { name: 'MessageSquare', label: '社群交流' },
  { name: 'Monitor', label: '影视媒体' },
  { name: 'Music', label: '音乐旋律' },
  { name: 'Headphones', label: '音频播客' },
  { name: 'Newspaper', label: '新闻阅读' },
  { name: 'Rocket', label: '极速效率' },
  { name: 'Search', label: '搜索发现' },
  { name: 'Shield', label: '安全防护' },
  { name: 'Wrench', label: '实用工具' },
  { name: 'Zap', label: '强力能量' },
];

export const AVAILABLE_CATEGORY_ICONS = CATEGORY_ICON_LIST.map((item) => item.name);
