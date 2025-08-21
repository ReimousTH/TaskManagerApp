import React, { useRef, useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  TouchableOpacity,
  ScrollView,
  Animated,
  PanResponder,
  Easing
} from 'react-native';
import { Video, ResizeMode } from 'expo-av';
import { Ionicons } from '@expo/vector-icons';

const { width } = Dimensions.get('window');

export default function VideoPlayerScreen() {
  const videoRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(0);
  const [showControls, setShowControls] = useState(true);
  const [isSeeking, setIsSeeking] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1.0);
  
  // YouTube-style dimensions - just use screen width and let height be automatic
  const videoWidth = width * 0.95; // Slightly smaller than full width
  const videoHeight = videoWidth * (9/16); // Standard 16:9 aspect ratio

  // Animation values
  const controlsOpacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    let timeout;
    if (showControls && isPlaying) {
      timeout = setTimeout(() => {
        hideControls();
      }, 3000);
    }
    return () => clearTimeout(timeout);
  }, [showControls, isPlaying]);

  const hideControls = () => {
    Animated.timing(controlsOpacity, {
      toValue: 0,
      duration: 300,
      easing: Easing.ease,
      useNativeDriver: true,
    }).start(() => {
      setShowControls(false);
    });
  };

  const showControlsWithAnimation = () => {
    setShowControls(true);
    Animated.timing(controlsOpacity, {
      toValue: 1,
      duration: 300,
      easing: Easing.ease,
      useNativeDriver: true,
    }).start();
  };

  const onPlaybackStatusUpdate = (status) => {
    if (status.isLoaded) {
      if (status.durationMillis) {
        setDuration(status.durationMillis);
      }
      if (status.positionMillis !== undefined) {
        setPosition(status.positionMillis);
      }
      if (status.didJustFinish) {
        setIsPlaying(false);
        showControlsWithAnimation();
      }
    }
  };

  const togglePlayPause = async () => {
    if (videoRef.current) {
      if (isPlaying) {
        await videoRef.current.pauseAsync();
      } else {
        await videoRef.current.playAsync();
      }
      setIsPlaying(!isPlaying);
    }
  };

  const seekToPosition = async (value) => {
    if (videoRef.current) {
      await videoRef.current.setPositionAsync(value);
      setPosition(value);
    }
  };

  const toggleMute = async () => {
    if (videoRef.current) {
      await videoRef.current.setIsMutedAsync(!isMuted);
      setIsMuted(!isMuted);
    }
  };

  const changePlaybackRate = async (rate) => {
    if (videoRef.current) {
      await videoRef.current.setRateAsync(rate, true);
      setPlaybackRate(rate);
    }
  };

  const enterFullscreen = async () => {
    if (videoRef.current) {
      await videoRef.current.presentFullscreenPlayer();
    }
  };

  const formatTime = (millis) => {
    if (!millis || millis < 0) return "0:00";
    const totalSeconds = Math.floor(millis / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
  };

  // PanResponder for seeking on progress bar
  const progressBarPanResponder = PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderMove: (evt, gestureState) => {
      if (!duration || duration <= 0) return;
      
      const seekPosition = (gestureState.moveX / videoWidth) * duration;
      const validSeekPosition = Math.max(0, Math.min(seekPosition, duration));
      
      setPosition(validSeekPosition);
      if (!isSeeking) setIsSeeking(true);
    },
    onPanResponderRelease: () => {
      if (isSeeking) {
        seekToPosition(position);
        setIsSeeking(false);
      }
    },
  });

  return (
    <ScrollView 
      style={styles.scrollContainer}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={true}
    >
      <View style={styles.container}>
        <Text style={styles.title}>Tutorial</Text>
        
        {/* YouTube-style video container - SIMPLE */}
        <View style={[styles.videoWrapper, { 
          width: videoWidth, 
          height: videoHeight
        }]}>
          <Video
            ref={videoRef}
            style={[styles.video, { 
              width: 1920,
              height: 1080,
			  transform : [{scale: videoWidth/1920}]
            }]}
            source={require('../../assets/videos/test.mp4')}

            shouldPlay={isPlaying}
            onPlaybackStatusUpdate={onPlaybackStatusUpdate}
            progressUpdateIntervalMillis={100}
            isMuted={isMuted}
            rate={playbackRate}
            useNativeControls={false}
          />

          <TouchableOpacity 
            style={[styles.controlsOverlay, { 
              width: videoWidth,
              height: videoHeight
            }]}
            activeOpacity={1}
            onPress={() => {
              if (showControls) {
                hideControls();
              } else {
                showControlsWithAnimation();
              }
            }}
          >
            {showControls && (
              <Animated.View style={{ 
                opacity: controlsOpacity,
                width: '100%',
                height: '100%',
                justifyContent: 'center',
                alignItems: 'center'
              }}>
                <TouchableOpacity onPress={togglePlayPause} style={styles.centerPlayPauseBtn}>
                  <Ionicons 
                    name={isPlaying ? "pause" : "play"} 
                    size={60} 
                    color="rgba(255, 255, 255, 0.8)" 
                  />
                </TouchableOpacity>
                
                <View style={[styles.bottomControls, { width: videoWidth }]}>
                  <View style={styles.progressContainer} {...progressBarPanResponder.panHandlers}>
                    <View style={styles.progressBar}>
                      <View style={[styles.progressFill, { width: duration ? `${(position / duration) * 100}%` : '0%' }]} />
                      <View style={[styles.progressThumb, { left: duration ? `${(position / duration) * 100}%` : '0%' }]} />
                    </View>
                  </View>
                  
                  <View style={styles.controlsRow}>
                    <View style={styles.leftControls}>
                      <TouchableOpacity onPress={togglePlayPause} style={styles.controlBtn}>
                        <Ionicons 
                          name={isPlaying ? "pause" : "play"} 
                          size={24} 
                          color="white" 
                        />
                      </TouchableOpacity>
                      
                      <TouchableOpacity onPress={toggleMute} style={styles.controlBtn}>
                        <Ionicons 
                          name={isMuted ? "volume-mute" : "volume-medium"} 
                          size={24} 
                          color="white" 
                        />
                      </TouchableOpacity>
                      
                      <Text style={styles.timeText}>
                        {formatTime(position)} / {formatTime(duration)}
                      </Text>
                    </View>
                    
                    <View style={styles.rightControls}>
                      <TouchableOpacity 
                        onPress={() => changePlaybackRate(playbackRate === 1.0 ? 1.5 : 1.0)} 
                        style={styles.controlBtn}
                      >
                        <Text style={styles.playbackRateText}>{playbackRate}x</Text>
                      </TouchableOpacity>
                      
                      <TouchableOpacity 
                        onPress={enterFullscreen} 
                        style={styles.controlBtn}
                      >
                        <Ionicons 
                          name="expand" 
                          size={24} 
                          color="white" 
                        />
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              </Animated.View>
            )}
          </TouchableOpacity>
        </View>

     
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollContainer: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  scrollContent: {
    padding: 16,
    alignItems: 'center',
  },
  container: {
    alignItems: 'center',
    width: '100%',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 20,
    color: '#333',
    textAlign: 'center',
  },
  videoWrapper: {
    overflow: 'hidden',
    marginBottom: 20,
    backgroundColor: '#000',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  video: {
    // Dimensions set dynamically
  },
  controlsOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  centerPlayPauseBtn: {
    padding: 10,
    borderRadius: 50,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  bottomControls: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    padding: 15,
    backgroundColor: 'rgba(0,0,0,0.7)',
  },
  progressContainer: {
    width: '100%',
    marginBottom: 10,
  },
  progressBar: {
    width: '100%',
    height: 4,
    backgroundColor: 'rgba(255,255,255,0.4)',
    borderRadius: 2,
  },
  progressFill: {
    height: '100%',
    backgroundColor: 'red',
    borderRadius: 2,
  },
  progressThumb: {
    position: 'absolute',
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: 'red',
    top: -6,
    marginLeft: -8,
  },
  controlsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  leftControls: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rightControls: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  controlBtn: {
    padding: 8,
    marginHorizontal: 5,
  },
  timeText: {
    color: 'white',
    fontSize: 14,
    marginLeft: 10,
  },
  playbackRateText: {
    color: 'white',
    fontSize: 14,
    fontWeight: 'bold',
  },
  additionalContent: {
    width: '100%',
    maxWidth: 500,
    padding: 20,
    backgroundColor: 'white',
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  contentTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 15,
    color: '#333',
    textAlign: 'center',
  },
  contentText: {
    fontSize: 16,
    color: '#666',
    marginBottom: 12,
    lineHeight: 22,
    textAlign: 'center',
  },
});