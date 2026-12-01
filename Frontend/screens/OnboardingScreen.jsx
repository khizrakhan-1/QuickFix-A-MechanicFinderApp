// import React, { useState, useRef } from 'react';
// import {
//   View,
//   Text,
//   TouchableOpacity,
//   StyleSheet,
//   Dimensions,
//   Animated,
//   Image,
//   StatusBar
// } from 'react-native';
// import LinearGradient from 'react-native-linear-gradient';
// import { useNavigation } from '@react-navigation/native';

// // Constants
// import colors from '../constants/colors';
// import styles from '../constants/styles';

// const { width } = Dimensions.get('window');

// const OnboardingScreen = () => {
//   const navigation = useNavigation();
//   const [currentSlide, setCurrentSlide] = useState(0);
//   const scrollX = useRef(new Animated.Value(0)).current;
//   const slidesRef = useRef(null);

//   const slides = [
//     {
//       id: '1',
//       title: 'Find Nearby Mechanics',
//       description: 'Connect with certified mechanics in your area instantly',
//       image: require('../assets/onboarding1.png'),
//     },
//     {
//       id: '2',
//       title: '24/7 Emergency Service',
//       description: 'Get help anytime, anywhere with our emergency roadside assistance',
//       image: require('../assets/onboarding2.png'),
//     },
//     {
//       id: '3',
//       title: 'Transparent Pricing',
//       description: 'No hidden fees. Know the cost before booking',
//       image: require('../assets/onboarding3.png'),
//     },
//   ];

//   const scrollTo = () => {
//     if (currentSlide < slides.length - 1) {
//       slidesRef.current.scrollToIndex({ index: currentSlide + 1 });
//     } else {
//       navigation.navigate('Login');
//     }
//   };

//   return (
//     <>
//       <StatusBar barStyle="light-content" backgroundColor={colors.primaryDark} />
//       <LinearGradient 
//         colors={[colors.primaryDark, colors.primary]} 
//         style={onboardingStyles.container}
//         start={{x: 0, y: 0}} 
//         end={{x: 1, y: 1}}
//       >
//         <Animated.FlatList
//           ref={slidesRef}
//           data={slides}
//           horizontal
//           pagingEnabled
//           showsHorizontalScrollIndicator={false}
//           onScroll={Animated.event(
//             [{ nativeEvent: { contentOffset: { x: scrollX } } }],
//             { useNativeDriver: false }
//           )}
//           scrollEventThrottle={16}
//           onMomentumScrollEnd={(e) => {
//             const slideIndex = Math.round(e.nativeEvent.contentOffset.x / width);
//             setCurrentSlide(slideIndex);
//           }}
//           renderItem={({ item }) => (
//             <View style={onboardingStyles.slide}>
//               <Image 
//                 source={item.image} 
//                 style={onboardingStyles.image} 
//                 resizeMode="contain" 
//               />
//               <Text style={onboardingStyles.title}>{item.title}</Text>
//               <Text style={onboardingStyles.description}>{item.description}</Text>
//             </View>
//           )}
//           keyExtractor={(item) => item.id}
//         />

//         <View style={onboardingStyles.footer}>
//           <View style={onboardingStyles.pagination}>
//             {slides.map((_, index) => {
//               const inputRange = [
//                 (index - 1) * width,
//                 index * width,
//                 (index + 1) * width,
//               ];
              
//               const dotWidth = scrollX.interpolate({
//                 inputRange,
//                 outputRange: [8, 16, 8],
//                 extrapolate: 'clamp',
//               });

//               const opacity = scrollX.interpolate({
//                 inputRange,
//                 outputRange: [0.3, 1, 0.3],
//                 extrapolate: 'clamp',
//               });

//               return (
//                 <Animated.View
//                   key={`dot-${index}`}
//                   style={[
//                     onboardingStyles.paginationDot,
//                     { 
//                       width: dotWidth,
//                       opacity,
//                       marginLeft: index !== 0 ? 10 : 0
//                     },
//                   ]}
//                 />
//               );
//             })}
//           </View>

//           <TouchableOpacity 
//             style={onboardingStyles.nextButton} 
//             onPress={scrollTo}
//             activeOpacity={0.7}
//           >
//             <Text style={onboardingStyles.nextButtonText}>
//               {currentSlide === slides.length - 1 ? 'Get Started' : 'Next'}
//             </Text>
//           </TouchableOpacity>
//         </View>
//       </LinearGradient>
//     </>
//   );
// };

// // Local styles specific to this component
// const onboardingStyles = StyleSheet.create({
//   container: {
//     flex: 1,
//   },
//   slide: {
//     width,
//     padding: 20,
//     alignItems: 'center',
//     justifyContent: 'center',
//     paddingTop: 40,
//   },
//   image: {
//     width: width * 0.8,
//     height: width * 0.8,
//     marginBottom: 40,
//   },
//   title: {
//     fontSize: 28,
//     fontWeight: 'bold',
//     color: colors.white,
//     textAlign: 'center',
//     marginBottom: 15,
//     fontFamily: styles.fonts.bold,
//   },
//   description: {
//     fontSize: 16,
//     color: 'rgba(255,255,255,0.7)',
//     textAlign: 'center',
//     paddingHorizontal: 30,
//     lineHeight: 23,
//     fontFamily: styles.fonts.regular,
//   },
//   footer: {
//     position: 'absolute',
//     bottom: 50,
//     left: 0,
//     right: 0,
//     paddingHorizontal: 20,
//   },
//   pagination: {
//     flexDirection: 'row',
//     justifyContent: 'center',
//     marginBottom: 30,
//   },
//   paginationDot: {
//     height: 8,
//     borderRadius: 4,
//     backgroundColor: colors.white,
//   },
//   nextButton: {
//     backgroundColor: colors.accent,
//     paddingVertical: 15,
//     borderRadius: 30,
//     alignItems: 'center',
//     ...styles.shadow.small,
//   },
//   nextButtonText: {
//     color: colors.white,
//     fontSize: 18,
//     fontWeight: 'bold',
//     fontFamily: styles.fonts.medium,
//   },
// });

// export default OnboardingScreen;

import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  Animated,
  Image,
  StatusBar
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { useNavigation } from '@react-navigation/native';

const { width } = Dimensions.get('window');

const OnboardingScreen = () => {
  const navigation = useNavigation();
  const [currentSlide, setCurrentSlide] = useState(0);
  const scrollX = useRef(new Animated.Value(0)).current;
  const slidesRef = useRef(null);

  const slides = [
    {
      id: '1',
      title: 'Find Nearby Mechanics',
      description: 'Connect with certified mechanics in your area instantly',
      image: require('../auth/assets/onboarding1.png'),
    },
    {
      id: '2',
      title: 'Emergency Service',
      description: 'Get help anytime, anywhere with our emergency roadside assistance',
      image: require('../auth/assets/onboarding2.png'),
    },
    {
      id: '3',
      title: 'Transparent Pricing',
      description: 'No hidden fees. Know the cost before booking',
      image: require('../auth/assets/onboarding3.png'),
    },
  ];

  const scrollTo = () => {
    if (currentSlide < slides.length - 1) {
      slidesRef.current.scrollToIndex({ index: currentSlide + 1 });
    } else {
      navigation.navigate('Login');
    }
  };

  return (
    <>
      <StatusBar barStyle="light-content" backgroundColor="#1A1A2E" />
      <LinearGradient 
        colors={['#f0f0f0', '#003366']} 
        style={styles.container}
        start={{x: 0, y: 0}} 
        end={{x: 1, y: 1}}
      >
        <Animated.FlatList
          ref={slidesRef}
          data={slides}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onScroll={Animated.event(
            [{ nativeEvent: { contentOffset: { x: scrollX } } }],
            { useNativeDriver: false }
          )}
          scrollEventThrottle={16}
          onMomentumScrollEnd={(e) => {
            const slideIndex = Math.round(e.nativeEvent.contentOffset.x / width);
            setCurrentSlide(slideIndex);
          }}
          renderItem={({ item }) => (
            <View style={styles.slide}>
              <Image 
                source={item.image} 
                style={styles.image} 
                resizeMode="contain" 
              />
              <Text style={styles.title}>{item.title}</Text>
              <Text style={styles.description}>{item.description}</Text>
            </View>
          )}
          keyExtractor={(item) => item.id}
        />

        <View style={styles.footer}>
          <View style={styles.pagination}>
            {slides.map((_, index) => {
              const inputRange = [
                (index - 1) * width,
                index * width,
                (index + 1) * width,
              ];
              
              const dotWidth = scrollX.interpolate({
                inputRange,
                outputRange: [8, 16, 8],
                extrapolate: 'clamp',
              });

              const opacity = scrollX.interpolate({
                inputRange,
                outputRange: [0.3, 1, 0.3],
                extrapolate: 'clamp',
              });

              return (
                <Animated.View
                  key={`dot-${index}`}
                  style={[
                    styles.paginationDot,
                    { 
                      width: dotWidth,
                      opacity,
                      marginLeft: index !== 0 ? 10 : 0
                    },
                  ]}
                />
              );
            })}
          </View>

          <TouchableOpacity 
            style={styles.nextButton} 
            onPress={scrollTo}
            activeOpacity={0.7}
          >
            <Text style={styles.nextButtonText}>
              {currentSlide === slides.length - 1 ? 'Get Started' : 'Next'}
            </Text>
          </TouchableOpacity>
        </View>
      </LinearGradient>
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  slide: {
    width,
    padding: 20,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 40,
  },
  image: {
    width: width * 0.8,
    height: width * 0.8,
    marginBottom: 40,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFF',
    textAlign: 'center',
    marginBottom: 15,
  },
  description: {
    fontSize: 16,
    color: '#f0f0f0',
    textAlign: 'center',
    paddingHorizontal: 30,
    lineHeight: 23,
  },
  footer: {
    position: 'absolute',
    bottom: 50,
    left: 0,
    right: 0,
    paddingHorizontal: 20,
  },
  pagination: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: 30,
  },
  paginationDot: {
    height: 8,
    borderRadius: 4,
    backgroundColor: '#FFF',
  },
  nextButton: {
    backgroundColor: '#003366',
    paddingVertical: 15,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#FFF',
    marginHorizontal: 20,
  },
  nextButtonText: {
    color: '#FFF',
    fontSize: 18,
    fontWeight: 'bold',
  },
});

export default OnboardingScreen