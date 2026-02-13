# Testing Guide

## Overview
This is a test context file to verify that custom abilities can load external markdown files.

## Testing Methodology

### Phase 1: Unit Testing
- Write tests for individual functions
- Mock external dependencies
- Verify edge cases and error handling

### Phase 2: Integration Testing
- Test component interactions
- Verify data flow between modules
- Test API endpoints and database operations

### Phase 3: End-to-End Testing
- Test complete user workflows
- Verify UI interactions
- Test across different browsers/environments

## Best Practices

1. **Write tests first** (TDD approach)
2. **Keep tests simple and focused**
3. **Use descriptive test names**
4. **Test both success and failure cases**
5. **Mock external dependencies**
6. **Maintain test independence**

## Common Testing Patterns

### Arrange-Act-Assert (AAA)
```typescript
test('should calculate total correctly', () => {
  // Arrange
  const items = [10, 20, 30]
  
  // Act
  const total = calculateTotal(items)
  
  // Assert
  expect(total).toBe(60)
})
```

### Given-When-Then (BDD)
```typescript
test('given valid items, when calculating total, then returns sum', () => {
  // Given
  const items = [10, 20, 30]
  
  // When
  const total = calculateTotal(items)
  
  // Then
  expect(total).toBe(60)
})
```

## Testing Tools

- **Vitest** - Fast unit testing framework
- **Jest** - Popular testing framework
- **Playwright** - E2E testing
- **Cypress** - E2E testing with great DX
