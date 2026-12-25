import { useLayoutEffect, useState } from 'react';
import styled from '@emotion/styled';
import { connect } from 'react-redux';
import { translate } from 'react-polyglot';
import {
  DndContext,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { restrictToParentElement, restrictToVerticalAxis } from '@dnd-kit/modifiers';
import { CSS } from '@dnd-kit/utilities';
import { Icon, buttons, colors, components, lengths } from 'decap-cms-ui-default';

import { reorderEntries } from '../../actions/entries';
import { selectEntryCollectionTitle } from '../../reducers/collections';
import { selectOrderedEntries } from '../../reducers/entries';
import { history } from '../../routing/history';

const Actions = styled.div`
  display: flex;
  justify-content: flex-end;
  gap: 6px;
  margin-top: 22px;
  width: ${lengths.topCardWidth};
  max-width: 100%;
`;

const CancelButton = styled.button`
  ${buttons.button};
  ${buttons.medium};
  ${buttons.grayText};
  padding: 0 14px;
`;

const SaveButton = styled.button`
  ${buttons.button};
  ${buttons.medium};
  ${buttons.green};
  padding: 0 14px;

  &:disabled {
    ${buttons.disabled};
  }
`;

const List = styled.ol`
  list-style-type: none;
  margin: 16px 0;
`;

const Item = styled.li`
  ${components.card};
  width: ${lengths.topCardWidth};
  max-width: 100%;
  margin-bottom: 10px;
  position: relative;
  z-index: ${props => (props.isDragging ? 1 : 0)};
`;

const ItemHandle = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px 20px;
  color: ${colors.textLead};
  font-weight: 500;
  cursor: grab;
`;

function OrderItem({ id, title, disabled }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id,
    disabled,
  });

  return (
    <Item
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      isDragging={isDragging}
    >
      <ItemHandle {...attributes} {...listeners}>
        <Icon type="drag-handle" size="small" />
        {title}
      </ItemHandle>
    </Item>
  );
}

export function EntriesOrder({ collection, entries, reorderEntries, onClose, t }) {
  const [items, setItems] = useState(() =>
    entries.map(entry => ({
      id: entry.get('slug'),
      title: selectEntryCollectionTitle(collection, entry),
    })),
  );
  const [hasChanged, setHasChanged] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const leaveMessage = t('editor.editor.onLeavePage');

  // A layout effect, because the editor blocks the history as soon as it is mounted.
  useLayoutEffect(() => {
    if (!hasChanged) {
      return;
    }
    function handleBeforeUnload(event) {
      event.returnValue = leaveMessage;
    }
    const unblock = history.block(() => leaveMessage);
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      unblock();
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [hasChanged, leaveMessage]);

  function handleDragEnd({ active, over }) {
    if (over && active.id !== over.id) {
      const ids = items.map(({ id }) => id);
      setItems(arrayMove(items, ids.indexOf(active.id), ids.indexOf(over.id)));
      setHasChanged(true);
    }
  }

  async function handleSave() {
    setIsSaving(true);
    try {
      await reorderEntries(
        collection,
        items.map(({ id }) => id),
      );
      onClose();
    } catch {
      setIsSaving(false);
    }
  }

  return (
    <>
      <Actions>
        <CancelButton onClick={onClose} disabled={isSaving}>
          {t('collection.collectionTop.cancelReorder')}
        </CancelButton>
        <SaveButton onClick={handleSave} disabled={isSaving || !hasChanged}>
          {t(`collection.collectionTop.${isSaving ? 'savingOrder' : 'saveOrder'}`)}
        </SaveButton>
      </Actions>
      <DndContext
        modifiers={[restrictToVerticalAxis, restrictToParentElement]}
        collisionDetection={closestCenter}
        sensors={sensors}
        onDragEnd={handleDragEnd}
      >
        <SortableContext items={items} strategy={verticalListSortingStrategy}>
          <List>
            {items.map(({ id, title }) => (
              <OrderItem key={id} id={id} title={title} disabled={isSaving} />
            ))}
          </List>
        </SortableContext>
      </DndContext>
    </>
  );
}

function mapStateToProps(state, { collection }) {
  return { entries: selectOrderedEntries(state.entries, collection) };
}

export default connect(mapStateToProps, { reorderEntries })(translate()(EntriesOrder));
