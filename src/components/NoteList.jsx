import React, { useState } from 'react';
import './NoteList.css';

function NoteList({
  notes,
  selectedNote,
  onNoteSelect,
  onNoteCreate,
  onNoteDelete,
  currentTheme,
}) {
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diff = now - date;
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));

    if (days === 0) {
      return '今天';
    } else if (days === 1) {
      return '昨天';
    } else if (days < 7) {
      return `${days}天前`;
    } else {
      return date.toLocaleDateString('zh-CN');
    }
  };

  return (
    <div className="note-list">
      <div className="note-list-header">
        <h2>{currentTheme?.name || '选择主题'}</h2>
        {currentTheme && (
          <button
            className="btn-new-note"
            onClick={onNoteCreate}
            title="新建笔记"
          >
            + 新建笔记
          </button>
        )}
      </div>

      <div className="notes-container">
        {!currentTheme ? (
          <div className="empty-state">
            <p>请先选择或创建一个主题</p>
          </div>
        ) : notes.length === 0 ? (
          <div className="empty-state">
            <p>暂无笔记</p>
            <button onClick={onNoteCreate}>创建第一篇笔记</button>
          </div>
        ) : (
          notes.map((note) => (
            <div
              key={note.id}
              className={`note-item ${selectedNote?.id === note.id ? 'active' : ''}`}
              onClick={() => onNoteSelect(note)}
            >
              <div className="note-item-header">
                <h3 className="note-title">{note.title || '无标题'}</h3>
                <button
                  className="btn-delete"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (window.confirm('确定删除这篇笔记吗？')) {
                      onNoteDelete(note.id);
                    }
                  }}
                  title="删除笔记"
                >
                  🗑️
                </button>
              </div>
              <div className="note-preview">
                {note.content ? note.content.substring(0, 100) : '空白笔记'}
              </div>
              <div className="note-meta">
                <span>{formatDate(note.updated_at)}</span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default NoteList;
