import { View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, Dimensions } from 'react-native';
import { useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { showAlert, showConfirm } from '../../utils/alerts';
import { validateTask } from '../../utils/validation';

const { width, height } = Dimensions.get('window');


const Scale = (size: number) => (width / 375) * size;
const verticalScale = (size: number) => (height / 812) * size;
const moderateScale = (size: number, factor = 0.025) => size + (Scale(size) - size) * factor;


export default function AddTaskScreen() {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const router = useRouter();

  const validateForm = (): boolean => {
    const validation = validateTask({ title, description, location });
    
    if (!validation.isValid) {
      // Convert array errors to field-specific errors
      const fieldErrors: Record<string, string> = {};
      validation.errors.forEach(error => {
        if (error.includes('title')) fieldErrors.title = error;
        else if (error.includes('description')) fieldErrors.description = error;
        else if (error.includes('location')) fieldErrors.location = error;
        else fieldErrors.general = error;
      });
      
      setErrors(fieldErrors);
      
      // Show first error as alert
      if (validation.errors.length > 0) {
        showAlert('Validation Error', validation.errors[0], 'error');
      }
      
      return false;
    }
    
    setErrors({});
    return true;
  };

  const saveTask = async () => {
    if (!validateForm()) return;

    setIsSubmitting(true);

    try {
      const newTask = {
        id: Date.now().toString(),
        title: title.trim(),
        description: description.trim(),
        location: location.trim() || 'No location specified',
        status: 'Pending',
        date: new Date().toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit'
        })
      };

      const storedTasks = await AsyncStorage.getItem('tasks');
      const tasks = storedTasks ? JSON.parse(storedTasks) : [];
      tasks.push(newTask);
      
      await AsyncStorage.setItem('tasks', JSON.stringify(tasks));
      
      showAlert('Success', 'Task added successfully!', 'success');
      
      // Clear form and navigate back
      setTitle('');
      setDescription('');
      setLocation('');
      router.navigate("task");
      
    } catch (error) {
      showAlert('Error', 'Failed to save task. Please try again.', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancel = async () => {
    if (title.trim() || description.trim() || location.trim()) {
      const shouldDiscard = await showConfirm({
        title: 'Discard Changes',
        message: 'You have unsaved changes. Are you sure you want to discard them?',
        confirmText: 'Discard',
        cancelText: 'Keep Editing'
      });
      
      if (shouldDiscard) {
        router.back();
      }
    } else {
      router.back();
    }
  };

  return (
    <ScrollView 
      style={styles.container}
      contentContainerStyle={styles.scrollContent}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.title}>➕ Add New Task</Text>
      
      <View style={styles.form}>
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Task Title *</Text>
          <TextInput 
            style={[styles.input, errors.title && styles.inputError]} 
            placeholder="Enter task title"
            placeholderTextColor="#999"
            value={title}
            onChangeText={(text) => {
              setTitle(text);
              if (errors.title) setErrors(prev => ({ ...prev, title: '' }));
            }}
            maxLength={100}
            returnKeyType="next"
          />
          {errors.title && <Text style={styles.errorText}>{errors.title}</Text>}
          <Text style={styles.charCount}>{title.length}/100</Text>
        </View>
        
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Description *</Text>
          <TextInput 
            style={[styles.input, styles.textArea, errors.description && styles.inputError]} 
            placeholder="Enter task description"
            multiline 
            numberOfLines={4}
            placeholderTextColor="#999"
            value={description}
            onChangeText={(text) => {
              setDescription(text);
              if (errors.description) setErrors(prev => ({ ...prev, description: '' }));
            }}
            maxLength={500}
            textAlignVertical="top"
          />
          {errors.description && <Text style={styles.errorText}>{errors.description}</Text>}
          <Text style={styles.charCount}>{description.length}/500</Text>
        </View>
        
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Location (optional)</Text>
          <TextInput 
            style={[styles.input, errors.location && styles.inputError]} 
            placeholder="Enter location"
            placeholderTextColor="#999"
            value={location}
            onChangeText={(text) => {
              setLocation(text);
              if (errors.location) setErrors(prev => ({ ...prev, location: '' }));
            }}
            maxLength={100}
            returnKeyType="done"
          />
          {errors.location && <Text style={styles.errorText}>{errors.location}</Text>}
          <Text style={styles.charCount}>{location.length}/100</Text>
        </View>
        
        {errors.general && (
          <Text style={styles.generalError}>{errors.general}</Text>
        )}
        
        <View style={styles.buttonContainer}>
          <TouchableOpacity 
            style={[styles.button, styles.cancelButton]}
            onPress={handleCancel}
            disabled={isSubmitting}
          >
            <Text style={styles.cancelButtonText}>Cancel</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={[styles.button, styles.saveButton, isSubmitting && styles.saveButtonDisabled]}
            onPress={saveTask}
            disabled={isSubmitting}
          >
            <Text style={styles.saveButtonText}>
              {isSubmitting ? 'Saving...' : '💾 Save Task'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  scrollContent: {
    flexGrow: 1,
    padding: moderateScale(16),
  },
  title: { 
    fontSize: moderateScale(28),
    fontWeight: 'bold', 
    marginBottom: verticalScale(25),
    textAlign: 'center',
    color: '#6200ee'
  },
  form: {
    backgroundColor: 'white',
    padding: moderateScale(20),
    borderRadius: moderateScale(12),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: moderateScale(2) },
    shadowOpacity: 0.1,
    shadowRadius: moderateScale(4),
    elevation: 3,
  },
  inputGroup: {
    marginBottom: verticalScale(20),
  },
  label: {
    fontSize: moderateScale(16),
    fontWeight: '600',
    marginBottom: verticalScale(8),
    color: '#333',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    padding: moderateScale(16),
    borderRadius: moderateScale(8),
    fontSize: moderateScale(16),
    color: '#333',
    backgroundColor: '#fff',
  },
  inputError: {
    borderColor: '#ff3b30',
    backgroundColor: '#fffafa',
  },
  textArea: {
    height: verticalScale(120),
    textAlignVertical: 'top',
  },
  charCount: {
    fontSize: moderateScale(12),
    color: '#999',
    textAlign: 'right',
    marginTop: verticalScale(4),
  },
  errorText: {
    color: '#ff3b30',
    fontSize: moderateScale(12),
    marginTop: verticalScale(4),
  },
  generalError: {
    color: '#ff3b30',
    fontSize: moderateScale(14),
    textAlign: 'center',
    marginBottom: verticalScale(16),
    padding: moderateScale(8),
    backgroundColor: '#fffafa',
    borderRadius: moderateScale(6),
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: moderateScale(12),
    marginTop: verticalScale(10),
  },
  button: {
    flex: 1,
    padding: moderateScale(16),
    borderRadius: moderateScale(8),
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButton: {
    backgroundColor: '#f1f3f5',
    borderWidth: 1,
    borderColor: '#dee2e6',
  },
  saveButton: {
    backgroundColor: '#4CAF50',
  },
  saveButtonDisabled: {
    backgroundColor: '#a5d6a7',
    opacity: 0.7,
  },
  cancelButtonText: {
    color: '#495057',
    fontSize: moderateScale(16),
    fontWeight: '600',
  },
  saveButtonText: {
    color: 'white',
    fontSize: moderateScale(16),
    fontWeight: 'bold',
  },
});