import styled from '@emotion/styled';
import { buttons, lengths } from 'decap-cms-ui-default';

import ViewStyleControl from './ViewStyleControl';
import SortControl from './SortControl';
import FilterControl from './FilterControl';
import GroupControl from './GroupControl';

const CollectionControlsContainer = styled.div`
  display: flex;
  flex-flow: row-reverse wrap;
  align-items: center;
  gap: 6px 0;
  margin-top: 22px;
  width: ${lengths.topCardWidth};
  max-width: 100%;

  @media (min-width: 500px) {
    gap: 6px;
  }
`;

const ReorderButton = styled.button`
  ${buttons.button};
  ${buttons.medium};
  ${buttons.grayText};
  padding: 0 14px;
  font-size: 14px;
`;

function CollectionControls({
  viewStyle,
  onChangeViewStyle,
  sortableFields,
  onSortClick,
  sort,
  viewFilters,
  viewGroups,
  onFilterClick,
  onGroupClick,
  onReorderClick,
  t,
  filter,
  group,
}) {
  return (
    <CollectionControlsContainer>
      <ViewStyleControl viewStyle={viewStyle} onChangeViewStyle={onChangeViewStyle} t={t} />
      {viewGroups.length > 0 && (
        <GroupControl viewGroups={viewGroups} onGroupClick={onGroupClick} t={t} group={group} />
      )}
      {viewFilters.length > 0 && (
        <FilterControl
          viewFilters={viewFilters}
          onFilterClick={onFilterClick}
          t={t}
          filter={filter}
        />
      )}
      {sortableFields.length > 0 && (
        <SortControl fields={sortableFields} sort={sort} onSortClick={onSortClick} />
      )}
      {onReorderClick && (
        <ReorderButton onClick={onReorderClick}>
          {t('collection.collectionTop.reorder')}
        </ReorderButton>
      )}
    </CollectionControlsContainer>
  );
}

export default CollectionControls;
