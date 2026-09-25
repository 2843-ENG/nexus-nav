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

  // 0. Dedicated Adult 18+ Badge Icon
  if (name === 'Adult18' || name === '18+' || name === 'Adult' || name === 'AdultIcon') {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
        width={size}
        height={size}
      >
        <circle cx="12" cy="12" r="10" />
        <text
          x="12"
          y="15.2"
          textAnchor="middle"
          fontSize="8.5"
          fontWeight="800"
          fill="currentColor"
          stroke="none"
          fontFamily="ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
        >
          18+
        </text>
      </svg>
    );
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
  group?: 'adult' | 'common' | 'work' | 'media';
}

export const CATEGORY_ICON_LIST: IconMeta[] = [
  { name: 'Star', label: '常用推荐', group: 'common' },
  { name: 'Folder', label: '文件夹', group: 'common' },
  { name: 'Sparkles', label: '人工智能', group: 'common' },
  { name: 'Code2', label: '开发编程', group: 'work' },
  { name: 'Terminal', label: '命令行端', group: 'work' },
  { name: 'Cpu', label: '数码硬件', group: 'work' },
  { name: 'Globe', label: '全球网络', group: 'work' },
  { name: 'Palette', label: '设计美工', group: 'work' },
  { name: 'Briefcase', label: '效率办公', group: 'work' },
  { name: 'Coffee', label: '休闲摸鱼', group: 'media' },
  { name: 'Bookmark', label: '常用书签', group: 'common' },
  { name: 'Compass', label: '探索发现', group: 'common' },
  { name: 'LayoutGrid', label: '综合导航', group: 'common' },
  { name: 'Library', label: '资料知识', group: 'work' },
  { name: 'MessageSquare', label: '社群交流', group: 'media' },
  { name: 'Monitor', label: '影视媒体', group: 'media' },
  { name: 'Music', label: '音乐旋律', group: 'media' },
  { name: 'Headphones', label: '音频播客', group: 'media' },
  { name: 'Newspaper', label: '新闻阅读', group: 'media' },
  { name: 'Rocket', label: '极速效率', group: 'work' },
  { name: 'Search', label: '搜索发现', group: 'common' },
  { name: 'Shield', label: '安全防护', group: 'work' },
  { name: 'Wrench', label: '实用工具', group: 'work' },
  { name: 'Zap', label: '强力能量', group: 'common' },
  { name: 'Adult18', label: '瑟瑟', group: 'adult' },
];

export const AVAILABLE_CATEGORY_ICONS = CATEGORY_ICON_LIST.map((item) => item.name);
