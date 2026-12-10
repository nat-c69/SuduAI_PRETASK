import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import OrderTable from '../src/components/OrderTable.vue';
import { todayIso } from '../src/utils/formatters.js';

function futureIso(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return todayIso(d);
}

const sampleOrders = [
  {
    id: 1,
    productName: 'CNC Aluminum Housing',
    quantity: 1250,
    status: 'In Progress',
    dueDate: '2026-01-10',
    priority: { score: 96, label: 'Critical', reason: 'Overdue · 1,250 units' },
  },
  {
    id: 2,
    productName: 'Steel Mounting Bracket',
    quantity: 40,
    status: 'Pending',
    dueDate: futureIso(5),
    priority: { score: 51, label: 'High', reason: 'Due in 5d · 40 units' },
  },
  {
    id: 3,
    productName: 'Completed Overdue Gear',
    quantity: 20,
    status: 'Completed',
    dueDate: '2026-01-05',
    updatedAt: new Date().toISOString(),
    priority: { score: 0, label: 'Low', reason: 'Order completed' },
  },
  {
    id: 4,
    productName: 'Completed On-Time Valve',
    quantity: 80,
    status: 'Completed',
    dueDate: futureIso(3),
    updatedAt: new Date().toISOString(),
    priority: { score: 0, label: 'Low', reason: 'Order completed' },
  },
];

describe('OrderTable.vue — Order List Rendering', () => {
  it('renders order rows with formatted IDs, priorities, statuses, "(late)" on overdue completions, and blank completed actions', async () => {
    const wrapper = mount(OrderTable, {
      props: {
        orders: sampleOrders,
        meta: { page: 1, limit: 20, total: 4, totalPages: 1 },
        loading: false,
        isUpdating: () => false,
      },
    });

    const rows = wrapper.findAll('tbody tr');
    expect(rows).toHaveLength(4);

    // Row 1: active overdue order (no "(late)" yet, shows Complete + Reschedule actions)
    expect(rows[0].text()).toContain('P01');
    expect(rows[0].text()).toContain('CNC Aluminum Housing');
    expect(rows[0].text()).toContain('1,250');
    expect(rows[0].text()).toContain('Critical');
    expect(rows[0].find('[data-test="completed-late"]').exists()).toBe(false);
    expect(rows[0].find('[data-test="advance-status"]').text()).toBe('Complete');

    // Row 2: active upcoming order
    expect(rows[1].text()).toContain('P02');
    expect(rows[1].text()).toContain('Steel Mounting Bracket');
    expect(rows[1].find('[data-test="advance-status"]').text()).toBe('Start');

    // Row 3: completed order whose due date was overdue -> shows "(late)" and empty actions
    expect(rows[2].text()).toContain('P03');
    expect(rows[2].text()).toContain('Completed Overdue Gear');
    expect(rows[2].find('[data-test="completed-late"]').text()).toBe('(late)');
    expect(rows[2].find('button').exists()).toBe(false);
    expect(rows[2].text()).not.toContain('Read-only');

    // Row 4: completed on-time order -> no "(late)" and empty actions
    expect(rows[3].text()).toContain('P04');
    expect(rows[3].find('[data-test="completed-late"]').exists()).toBe(false);
    expect(rows[3].find('button').exists()).toBe(false);

    // When Row 1 (overdue) transitions to Completed, "(late)" appears immediately beside its date
    const updatedOrders = [
      {
        ...sampleOrders[0],
        status: 'Completed',
        updatedAt: new Date().toISOString(),
        priority: { score: 0, label: 'Low', reason: 'Order completed' },
      },
      ...sampleOrders.slice(1),
    ];
    await wrapper.setProps({ orders: updatedOrders });

    const updatedRow1 = wrapper.findAll('tbody tr')[0];
    expect(updatedRow1.find('[data-test="completed-late"]').text()).toBe('(late)');
    expect(updatedRow1.find('button').exists()).toBe(false);
  });
});
