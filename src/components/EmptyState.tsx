interface EmptyStateProps {
  onClear: () => void;
}

export function EmptyState({ onClear }: EmptyStateProps) {
  return (
    <div className="empty-state">
      <p className="empty-state__title">沒有找到符合條件的英雄</p>
      <p className="empty-state__hint">請嘗試縮短搜尋文字，或放寬篩選條件。</p>
      <button type="button" className="clear-button empty-state__clear" onClick={onClear}>清除全部條件</button>
    </div>
  );
}
