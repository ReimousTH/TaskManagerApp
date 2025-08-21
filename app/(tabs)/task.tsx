import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Dimensions, Modal } from 'react-native';
import { useState, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Link, useFocusEffect } from 'expo-router';
import { showAlert, showConfirm } from '../../utils/alerts';
import { useHover } from '../../utils/useHover';

const { width, height } = Dimensions.get('window');

// Enhanced scaling functions
const scale = (size: number) => (width / 375) * size;
const verticalScale = (size: number) => (height / 812) * size;
const moderateScale = (size: number, factor = 0.025) => size + (scale(size) - size) * factor;

// Hoverable Components
const HoverableTouchableOpacity = ({ children, style, hoverStyle, onPress, ...props }: any) => {
  const { isHovered, onMouseEnter, onMouseLeave } = useHover();
  return (
    <TouchableOpacity
      style={[style, isHovered && hoverStyle]}
      onPress={onPress}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      {...props}
    >
      {children}
    </TouchableOpacity>
  );
};

interface Task {
  id: string;
  title: string;
  description: string;
  status: string;
  date: string;
  location: string;
}

type SortOption = 'date' | 'status' | 'title';
type FilterOption = 'all' | 'pending' | 'in-progress' | 'completed';

export default function TasksScreen() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [sortBy, setSortBy] = useState<SortOption>('date');
  const [filterBy, setFilterBy] = useState<FilterOption>('all');
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [isModalVisible, setIsModalVisible] = useState(false);

  // Load tasks from storage
  const loadTasks = async () => {
    try {
      const storedTasks = await AsyncStorage.getItem('tasks');
      if (storedTasks) {
        setTasks(JSON.parse(storedTasks));
      } else {
        setTasks([]);
      }
    } catch (error) {
      showAlert('Error', 'Failed to load tasks', 'error');
    }
  };

  // Reload tasks when screen comes into focus
  useFocusEffect(
    useCallback(() => {
      loadTasks();
    }, [])
  );

  // Delete a task with confirmation
  const deleteTask = async (taskId: string, taskTitle: string) => {
    const shouldDelete = await showConfirm({
      title: 'Delete Task',
      message: `Are you sure you want to delete "${taskTitle}"? This action cannot be undone.`,
      confirmText: 'Delete',
      cancelText: 'Cancel'
    });
    
    if (shouldDelete) {
      try {
        const updatedTasks = tasks.filter(task => task.id !== taskId);
        setTasks(updatedTasks);
        await AsyncStorage.setItem('tasks', JSON.stringify(updatedTasks));
        showAlert('Success', 'Task deleted successfully', 'success');
        
        // Close modal if the deleted task was being viewed
        if (selectedTask?.id === taskId) {
          setSelectedTask(null);
          setIsModalVisible(false);
        }
      } catch (error) {
        showAlert('Error', 'Failed to delete task', 'error');
      }
    }
  };

  // Update task status
  const updateStatus = async (taskId: string, newStatus: string) => {
    try {
      const updatedTasks = tasks.map(task => 
        task.id === taskId ? { ...task, status: newStatus } : task
      );
      setTasks(updatedTasks);
      await AsyncStorage.setItem('tasks', JSON.stringify(updatedTasks));
      
      // Update selected task if it's the one being viewed
      if (selectedTask?.id === taskId) {
        setSelectedTask({ ...selectedTask, status: newStatus });
      }
    } catch (error) {
      showAlert('Error', 'Failed to update task status', 'error');
    }
  };

  // View task details
  const viewTaskDetails = (task: Task) => {
    setSelectedTask(task);
    setIsModalVisible(true);
  };

  // Close modal
  const closeModal = () => {
    setIsModalVisible(false);
    setSelectedTask(null);
  };

  // Apply filters and sorting
  const filteredTasks = tasks.filter(task => 
    filterBy === 'all' || task.status.toLowerCase().replace(' ', '-') === filterBy
  );

  const sortedTasks = [...filteredTasks].sort((a, b) => {
    if (sortBy === 'date') return new Date(b.date).getTime() - new Date(a.date).getTime();
    if (sortBy === 'status') return a.status.localeCompare(b.status);
    return a.title.localeCompare(b.title);
  });

  // Get status color
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Completed': return '#4CAF50';
      case 'In Progress': return '#2196F3';
      case 'Pending': return '#FF9800';
      default: return '#9E9E9E';
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>📋 My Tasks ({filteredTasks.length})</Text>
      
      {/* Sort & Filter Controls */}
      <View style={styles.controls}>
        <View style={styles.controlGroup}>
          <Text style={styles.controlLabel}>Sort by:</Text>
          {(['date', 'status', 'title'] as SortOption[]).map(option => (
            <HoverableTouchableOpacity
              key={option}
              style={[styles.controlButton, sortBy === option && styles.activeControl]}
              hoverStyle={styles.controlButtonHover}
              onPress={() => setSortBy(option)}
            >
              <Text style={[styles.controlText, sortBy === option && styles.activeControlText]}>
                {option.charAt(0).toUpperCase() + option.slice(1)}
              </Text>
            </HoverableTouchableOpacity>
          ))}
        </View>
        
        <View style={styles.controlGroup}>
          <Text style={styles.controlLabel}>Filter:</Text>
          {(['all', 'pending', 'in-progress', 'completed'] as FilterOption[]).map(option => (
            <HoverableTouchableOpacity
              key={option}
              style={[styles.controlButton, filterBy === option && styles.activeControl]}
              hoverStyle={styles.controlButtonHover}
              onPress={() => setFilterBy(option)}
            >
              <Text style={[styles.controlText, filterBy === option && styles.activeControlText]}>
                {option === 'all' ? 'All' : option.split('-').map(word => 
                  word.charAt(0).toUpperCase() + word.slice(1)
                ).join(' ')}
              </Text>
            </HoverableTouchableOpacity>
          ))}
        </View>
      </View>

      {/* Tasks List */}
      <ScrollView style={styles.taskList} contentContainerStyle={styles.taskListContent}>
        {sortedTasks.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>No tasks found</Text>
            <Text style={styles.emptySubtext}>Try changing filters or add new tasks</Text>
          </View>
        ) : (
          sortedTasks.map((task) => (
            <HoverableTouchableOpacity
              key={task.id}
              style={styles.taskCard}
              hoverStyle={styles.taskCardHover}
              onPress={() => viewTaskDetails(task)}
              activeOpacity={0.7}
            >
              <View style={styles.taskHeader}>
                <Text style={styles.taskTitle} numberOfLines={1} ellipsizeMode="tail">
                  {task.title}
                </Text>
                <View style={[styles.statusBadge, { backgroundColor: getStatusColor(task.status) }]}>
                  <Text style={styles.statusBadgeText}>{task.status}</Text>
                </View>
              </View>
              
              <Text style={styles.taskDescription} numberOfLines={2} ellipsizeMode="tail">
                {task.description}
              </Text>
              
              <View style={styles.taskMeta}>
                {task.location && task.location !== 'No location specified' && (
                  <Text style={styles.taskLocation} numberOfLines={1} ellipsizeMode="tail">
                    📍 {task.location}
                  </Text>
                )}
                <Text style={styles.taskDate}>📅 {task.date}</Text>
              </View>
              
              <View style={styles.taskFooter}>
                <View style={styles.statusContainer}>
                  {['Pending', 'In Progress', 'Completed'].map(status => (
                    <HoverableTouchableOpacity
                      key={status}
                      style={[
                        styles.statusButton,
                        task.status === status && styles.activeStatus
                      ]}
                      hoverStyle={styles.statusButtonHover}
                      onPress={(e) => {
                        e.stopPropagation();
                        updateStatus(task.id, status);
                      }}
                    >
                      <Text style={[
                        styles.statusText,
                        task.status === status && styles.activeStatusText
                      ]}>
                        {status}
                      </Text>
                    </HoverableTouchableOpacity>
                  ))}
                </View>
                
                <HoverableTouchableOpacity
                  style={styles.deleteButton}
                  hoverStyle={styles.deleteButtonHover}
                  onPress={(e) => {
                    e.stopPropagation();
                    deleteTask(task.id, task.title);
                  }}
                >
                  <Text style={styles.deleteText}>🗑️</Text>
                </HoverableTouchableOpacity>
              </View>
            </HoverableTouchableOpacity>
          ))
        )}
      </ScrollView>

      {/* Add Task Button */}
      <Link href="/addtask" asChild>
        <HoverableTouchableOpacity
          style={styles.addButton}
          hoverStyle={styles.addButtonHover}
        >
          <Text style={styles.addButtonText}>➕ Add New Task</Text>
        </HoverableTouchableOpacity>
      </Link>

      {/* Task Detail Modal */}
      <Modal
        visible={isModalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={closeModal}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            {selectedTask && (
              <>
                <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle}>{selectedTask.title}</Text>
                  <HoverableTouchableOpacity 
                    onPress={closeModal} 
                    style={styles.closeButton}
                    hoverStyle={styles.closeButtonHover}
                  >
                    <Text style={styles.closeButtonText}>✕</Text>
                  </HoverableTouchableOpacity>
                </View>
                
                <ScrollView style={styles.modalContent}>
                  <View style={[styles.statusBadge, { 
                    backgroundColor: getStatusColor(selectedTask.status),
                    alignSelf: 'flex-start',
                    marginBottom: verticalScale(16)
                  }]}>
                    <Text style={styles.statusBadgeText}>{selectedTask.status}</Text>
                  </View>
                  
                  <View style={styles.detailSection}>
                    <Text style={styles.detailLabel}>Description</Text>
                    <Text style={styles.detailText}>{selectedTask.description}</Text>
                  </View>
                  
                  {selectedTask.location && selectedTask.location !== 'No location specified' && (
                    <View style={styles.detailSection}>
                      <Text style={styles.detailLabel}>Location</Text>
                      <Text style={styles.detailText}>📍 {selectedTask.location}</Text>
                    </View>
                  )}
                  
                  <View style={styles.detailSection}>
                    <Text style={styles.detailLabel}>Created</Text>
                    <Text style={styles.detailText}>📅 {selectedTask.date}</Text>
                  </View>
                </ScrollView>
                
                <View style={styles.modalFooter}>
                  <HoverableTouchableOpacity 
                    style={[styles.modalButton, styles.deleteButtonModal]}
                    hoverStyle={styles.deleteButtonModalHover}
                    onPress={() => deleteTask(selectedTask.id, selectedTask.title)}
                  >
                    <Text style={styles.modalButtonText}>Delete Task</Text>
                  </HoverableTouchableOpacity>
                  
                  <HoverableTouchableOpacity 
                    style={[styles.modalButton, styles.closeButtonModal]}
                    hoverStyle={styles.closeButtonModalHover}
                    onPress={closeModal}
                  >
                    <Text style={styles.modalButtonText}>Close</Text>
                  </HoverableTouchableOpacity>
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    padding: moderateScale(16),
    backgroundColor: '#f8f9fa'
  },
  title: { 
    fontSize: moderateScale(24),
    fontWeight: 'bold', 
    marginBottom: verticalScale(16),
    textAlign: 'center',
    color: '#6200ee'
  },
  controls: {
    backgroundColor: 'white',
    padding: moderateScale(12),
    borderRadius: moderateScale(12),
    marginBottom: verticalScale(16),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: moderateScale(1) },
    shadowOpacity: 0.1,
    shadowRadius: moderateScale(3),
    elevation: 2,
  },
  controlGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    marginBottom: verticalScale(8),
  },
  controlLabel: {
    fontWeight: '600',
    marginRight: moderateScale(8),
    width: moderateScale(50),
    fontSize: moderateScale(12),
    color: '#333',
  },
  controlButton: {
    paddingHorizontal: moderateScale(8),
    paddingVertical: moderateScale(4),
    borderRadius: moderateScale(6),
    marginRight: moderateScale(6),
    marginBottom: verticalScale(4),
    backgroundColor: '#e9ecef',
  },
  controlButtonHover: {
    backgroundColor: '#d6d8db',
    transform: [{ scale: 1.05 }],
  },
  controlText: {
    fontSize: moderateScale(12),
    color: '#495057',
  },
  activeControl: {
    backgroundColor: '#6200ee',
  },
  activeControlText: {
    color: 'white',
  },
  taskList: {
    flex: 1,
    marginBottom: verticalScale(16),
  },
  taskListContent: {
    paddingBottom: verticalScale(16),
  },
  taskCard: {
    backgroundColor: 'white',
    padding: moderateScale(16),
    borderRadius: moderateScale(12),
    marginBottom: verticalScale(12),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: moderateScale(1) },
    shadowOpacity: 0.1,
    shadowRadius: moderateScale(3),
    elevation: 2,
  },
  taskCardHover: {
    transform: [{ translateY: -2 }],
    shadowColor: '#000',
    shadowOffset: { width: 0, height: moderateScale(3) },
    shadowOpacity: 0.2,
    shadowRadius: moderateScale(5),
    elevation: 4,
  },
  taskHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: verticalScale(8),
  },
  taskTitle: {
    fontSize: moderateScale(18),
    fontWeight: 'bold',
    color: '#333',
    flex: 1,
    marginRight: moderateScale(8),
  },
  statusBadge: {
    paddingHorizontal: moderateScale(8),
    paddingVertical: moderateScale(4),
    borderRadius: moderateScale(12),
  },
  statusBadgeText: {
    color: 'white',
    fontSize: moderateScale(10),
    fontWeight: '600',
  },
  taskDescription: {
    fontSize: moderateScale(14),
    color: '#666',
    marginBottom: verticalScale(8),
    lineHeight: moderateScale(20),
  },
  taskMeta: {
    marginBottom: verticalScale(12),
  },
  taskLocation: {
    fontSize: moderateScale(12),
    color: '#888',
    marginBottom: verticalScale(4),
  },
  taskDate: {
    fontSize: moderateScale(12),
    color: '#888',
  },
  taskFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statusContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    flex: 1,
  },
  statusButton: {
    paddingHorizontal: moderateScale(8),
    paddingVertical: moderateScale(4),
    borderRadius: moderateScale(6),
    marginRight: moderateScale(6),
    marginBottom: verticalScale(4),
    backgroundColor: '#e9ecef',
  },
  statusButtonHover: {
    transform: [{ scale: 1.1 }],
  },
  activeStatus: {
    backgroundColor: '#6200ee',
  },
  statusText: {
    fontSize: moderateScale(12),
    color: '#6c757d',
  },
  activeStatusText: {
    color: 'white',
    fontWeight: '600',
  },
  deleteButton: {
    padding: moderateScale(6),
  },
  deleteButtonHover: {
    transform: [{ scale: 1.2 }],
    opacity: 0.8,
  },
  deleteText: {
    fontSize: moderateScale(18),
    color: '#dc3545',
  },
  addButton: {
    backgroundColor: '#6200ee',
    padding: moderateScale(16),
    borderRadius: moderateScale(12),
    alignItems: 'center',
  },
  addButtonHover: {
    backgroundColor: '#4a00e0',
    transform: [{ scale: 1.02 }],
  },
  addButtonText: {
    color: 'white',
    fontSize: moderateScale(18),
    fontWeight: 'bold',
  },
  emptyState: {
    alignItems: 'center',
    padding: verticalScale(40),
  },
  emptyText: {
    fontSize: moderateScale(18),
    color: '#666',
    marginBottom: verticalScale(8),
  },
  emptySubtext: {
    fontSize: moderateScale(14),
    color: '#999',
    textAlign: 'center',
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: moderateScale(20),
  },
  modalContainer: {
    backgroundColor: 'white',
    borderRadius: moderateScale(16),
    width: '100%',
    maxWidth: moderateScale(500),
    maxHeight: '80%',
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: moderateScale(20),
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
    backgroundColor: '#f8f9fa',
  },
  modalTitle: {
    fontSize: moderateScale(20),
    fontWeight: 'bold',
    color: '#333',
    flex: 1,
    marginRight: moderateScale(16),
  },
  closeButton: {
    padding: moderateScale(4),
    borderRadius: moderateScale(15),
  },
  closeButtonHover: {
    backgroundColor: '#f0f0f0',
  },
  closeButtonText: {
    fontSize: moderateScale(20),
    color: '#999',
  },
  modalContent: {
    padding: moderateScale(20),
  },
  detailSection: {
    marginBottom: verticalScale(20),
  },
  detailLabel: {
    fontSize: moderateScale(14),
    fontWeight: '600',
    color: '#666',
    marginBottom: verticalScale(8),
  },
  detailText: {
    fontSize: moderateScale(16),
    color: '#333',
    lineHeight: moderateScale(24),
  },
  modalFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    padding: moderateScale(20),
    borderTopWidth: 1,
    borderTopColor: '#eee',
    gap: moderateScale(12),
    backgroundColor: '#f8f9fa',
  },
  modalButton: {
    paddingVertical: moderateScale(10),
    paddingHorizontal: moderateScale(16),
    borderRadius: moderateScale(8),
  },
  deleteButtonModal: {
    backgroundColor: '#dc3545',
  },
  deleteButtonModalHover: {
    backgroundColor: '#c82333',
  },
  closeButtonModal: {
    backgroundColor: '#6200ee',
  },
  closeButtonModalHover: {
    backgroundColor: '#4a00e0',
  },
  modalButtonText: {
    color: 'white',
    fontSize: moderateScale(14),
    fontWeight: '600',
  },
});