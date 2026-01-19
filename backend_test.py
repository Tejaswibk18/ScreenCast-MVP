#!/usr/bin/env python3
"""
Comprehensive Backend API Tests for Screen Recorder MVP
Tests all API endpoints: upload, video streaming, metadata, and analytics
"""

import requests
import json
import os
import time
from io import BytesIO

# Configuration
BASE_URL = "https://clipshare-212.preview.emergentagent.com"
API_BASE = f"{BASE_URL}/api"

def create_dummy_video_file():
    """Create a small dummy .webm file for testing"""
    # Create a minimal WebM file header (just enough to be recognized as WebM)
    webm_header = bytes([
        0x1A, 0x45, 0xDF, 0xA3,  # EBML header
        0x9F, 0x42, 0x86, 0x81, 0x01,  # EBML version
        0x42, 0xF7, 0x81, 0x01,  # EBML read version
        0x42, 0xF2, 0x81, 0x04,  # EBML max ID length
        0x42, 0xF3, 0x81, 0x08,  # EBML max size length
        0x42, 0x82, 0x84, 0x77, 0x65, 0x62, 0x6D,  # Doc type: "webm"
        0x42, 0x87, 0x81, 0x02,  # Doc type version
        0x42, 0x85, 0x81, 0x02,  # Doc type read version
    ])
    
    # Add some dummy data to make it a reasonable size
    dummy_data = b'\x00' * 1000  # 1KB of dummy data
    
    return webm_header + dummy_data

def test_video_upload():
    """Test POST /api/upload endpoint"""
    print("\n=== Testing Video Upload ===")
    
    try:
        # Create dummy video file
        video_data = create_dummy_video_file()
        
        # Prepare form data
        files = {
            'video': ('test_video.webm', BytesIO(video_data), 'video/webm')
        }
        data = {
            'duration': '30.5'
        }
        
        # Make upload request
        response = requests.post(f"{API_BASE}/upload", files=files, data=data)
        
        print(f"Status Code: {response.status_code}")
        print(f"Response: {response.text}")
        
        if response.status_code == 200:
            result = response.json()
            video_id = result.get('id')
            share_url = result.get('shareUrl')
            
            print(f"✅ Upload successful!")
            print(f"Video ID: {video_id}")
            print(f"Share URL: {share_url}")
            
            return video_id
        else:
            print(f"❌ Upload failed with status {response.status_code}")
            return None
            
    except Exception as e:
        print(f"❌ Upload test failed with error: {str(e)}")
        return None

def test_video_streaming(video_id):
    """Test GET /api/videos/[id] endpoint with range requests"""
    print(f"\n=== Testing Video Streaming for ID: {video_id} ===")
    
    if not video_id:
        print("❌ No video ID provided, skipping streaming test")
        return False
    
    try:
        # Test 1: Full video request (no range)
        print("Testing full video request...")
        response = requests.get(f"{API_BASE}/videos/{video_id}")
        
        print(f"Status Code: {response.status_code}")
        print(f"Content-Type: {response.headers.get('Content-Type')}")
        print(f"Content-Length: {response.headers.get('Content-Length')}")
        
        if response.status_code == 200:
            print("✅ Full video request successful!")
        else:
            print(f"❌ Full video request failed: {response.text}")
            return False
        
        # Test 2: Range request (partial content)
        print("\nTesting range request...")
        headers = {'Range': 'bytes=0-499'}
        response = requests.get(f"{API_BASE}/videos/{video_id}", headers=headers)
        
        print(f"Status Code: {response.status_code}")
        print(f"Content-Range: {response.headers.get('Content-Range')}")
        print(f"Accept-Ranges: {response.headers.get('Accept-Ranges')}")
        print(f"Content-Length: {response.headers.get('Content-Length')}")
        
        if response.status_code == 206:
            print("✅ Range request successful!")
            return True
        else:
            print(f"❌ Range request failed: {response.text}")
            return False
            
    except Exception as e:
        print(f"❌ Video streaming test failed with error: {str(e)}")
        return False

def test_video_metadata(video_id):
    """Test GET /api/videos/[id]/metadata endpoint"""
    print(f"\n=== Testing Video Metadata for ID: {video_id} ===")
    
    if not video_id:
        print("❌ No video ID provided, skipping metadata test")
        return False
    
    try:
        response = requests.get(f"{API_BASE}/videos/{video_id}/metadata")
        
        print(f"Status Code: {response.status_code}")
        print(f"Response: {response.text}")
        
        if response.status_code == 200:
            metadata = response.json()
            required_fields = ['id', 'filename', 'createdAt', 'duration', 'size']
            
            print("✅ Metadata request successful!")
            print("Metadata fields:")
            for field in required_fields:
                value = metadata.get(field)
                print(f"  {field}: {value}")
                if value is None:
                    print(f"⚠️  Missing required field: {field}")
            
            return True
        else:
            print(f"❌ Metadata request failed: {response.text}")
            return False
            
    except Exception as e:
        print(f"❌ Metadata test failed with error: {str(e)}")
        return False

def test_analytics_update(video_id):
    """Test POST /api/analytics endpoint"""
    print(f"\n=== Testing Analytics Update for ID: {video_id} ===")
    
    if not video_id:
        print("❌ No video ID provided, skipping analytics update test")
        return False
    
    try:
        # Test analytics update
        analytics_data = {
            'videoId': video_id,
            'views': 5,
            'maxWatchedPercentage': 75.5
        }
        
        response = requests.post(
            f"{API_BASE}/analytics",
            json=analytics_data,
            headers={'Content-Type': 'application/json'}
        )
        
        print(f"Status Code: {response.status_code}")
        print(f"Response: {response.text}")
        
        if response.status_code == 200:
            result = response.json()
            if result.get('success'):
                print("✅ Analytics update successful!")
                return True
            else:
                print(f"❌ Analytics update failed: {result}")
                return False
        else:
            print(f"❌ Analytics update failed with status {response.status_code}")
            return False
            
    except Exception as e:
        print(f"❌ Analytics update test failed with error: {str(e)}")
        return False

def test_analytics_get(video_id):
    """Test GET /api/analytics?videoId=[id] endpoint"""
    print(f"\n=== Testing Analytics Retrieval for ID: {video_id} ===")
    
    if not video_id:
        print("❌ No video ID provided, skipping analytics get test")
        return False
    
    try:
        response = requests.get(f"{API_BASE}/analytics?videoId={video_id}")
        
        print(f"Status Code: {response.status_code}")
        print(f"Response: {response.text}")
        
        if response.status_code == 200:
            analytics = response.json()
            required_fields = ['videoId', 'views', 'maxWatchedPercentage']
            
            print("✅ Analytics retrieval successful!")
            print("Analytics data:")
            for field in required_fields:
                value = analytics.get(field)
                print(f"  {field}: {value}")
                if value is None:
                    print(f"⚠️  Missing required field: {field}")
            
            return True
        else:
            print(f"❌ Analytics retrieval failed: {response.text}")
            return False
            
    except Exception as e:
        print(f"❌ Analytics retrieval test failed with error: {str(e)}")
        return False

def test_error_cases():
    """Test error cases for all endpoints"""
    print("\n=== Testing Error Cases ===")
    
    error_tests_passed = 0
    total_error_tests = 0
    
    # Test 1: Upload without video file
    print("\n1. Testing upload without video file...")
    total_error_tests += 1
    try:
        response = requests.post(f"{API_BASE}/upload", data={'duration': '30'})
        if response.status_code == 400:
            print("✅ Correctly returned 400 for missing video file")
            error_tests_passed += 1
        else:
            print(f"❌ Expected 400, got {response.status_code}")
    except Exception as e:
        print(f"❌ Error test failed: {str(e)}")
    
    # Test 2: Get non-existent video
    print("\n2. Testing get non-existent video...")
    total_error_tests += 1
    try:
        fake_id = "non-existent-video-id"
        response = requests.get(f"{API_BASE}/videos/{fake_id}")
        if response.status_code == 404:
            print("✅ Correctly returned 404 for non-existent video")
            error_tests_passed += 1
        else:
            print(f"❌ Expected 404, got {response.status_code}")
    except Exception as e:
        print(f"❌ Error test failed: {str(e)}")
    
    # Test 3: Get metadata for non-existent video
    print("\n3. Testing get metadata for non-existent video...")
    total_error_tests += 1
    try:
        fake_id = "non-existent-video-id"
        response = requests.get(f"{API_BASE}/videos/{fake_id}/metadata")
        if response.status_code == 404:
            print("✅ Correctly returned 404 for non-existent video metadata")
            error_tests_passed += 1
        else:
            print(f"❌ Expected 404, got {response.status_code}")
    except Exception as e:
        print(f"❌ Error test failed: {str(e)}")
    
    # Test 4: Analytics update without videoId
    print("\n4. Testing analytics update without videoId...")
    total_error_tests += 1
    try:
        response = requests.post(
            f"{API_BASE}/analytics",
            json={'views': 5},
            headers={'Content-Type': 'application/json'}
        )
        if response.status_code == 400:
            print("✅ Correctly returned 400 for missing videoId")
            error_tests_passed += 1
        else:
            print(f"❌ Expected 400, got {response.status_code}")
    except Exception as e:
        print(f"❌ Error test failed: {str(e)}")
    
    # Test 5: Get analytics without videoId
    print("\n5. Testing get analytics without videoId...")
    total_error_tests += 1
    try:
        response = requests.get(f"{API_BASE}/analytics")
        if response.status_code == 400:
            print("✅ Correctly returned 400 for missing videoId parameter")
            error_tests_passed += 1
        else:
            print(f"❌ Expected 400, got {response.status_code}")
    except Exception as e:
        print(f"❌ Error test failed: {str(e)}")
    
    print(f"\nError tests passed: {error_tests_passed}/{total_error_tests}")
    return error_tests_passed == total_error_tests

def check_data_persistence():
    """Check if data files are created in /app/data/"""
    print("\n=== Checking Data Persistence ===")
    
    data_dir = "/app/data"
    videos_dir = "/app/data/videos"
    metadata_file = "/app/data/metadata.json"
    analytics_file = "/app/data/analytics.json"
    
    checks_passed = 0
    total_checks = 4
    
    # Check data directory
    if os.path.exists(data_dir):
        print("✅ Data directory exists")
        checks_passed += 1
    else:
        print("❌ Data directory missing")
    
    # Check videos directory
    if os.path.exists(videos_dir):
        print("✅ Videos directory exists")
        checks_passed += 1
        
        # List video files
        video_files = os.listdir(videos_dir)
        print(f"Video files found: {len(video_files)}")
        for file in video_files[:3]:  # Show first 3 files
            print(f"  - {file}")
    else:
        print("❌ Videos directory missing")
    
    # Check metadata file
    if os.path.exists(metadata_file):
        print("✅ Metadata file exists")
        checks_passed += 1
        try:
            with open(metadata_file, 'r') as f:
                metadata = json.load(f)
            print(f"Metadata entries: {len(metadata)}")
        except Exception as e:
            print(f"⚠️  Error reading metadata file: {str(e)}")
    else:
        print("❌ Metadata file missing")
    
    # Check analytics file
    if os.path.exists(analytics_file):
        print("✅ Analytics file exists")
        checks_passed += 1
        try:
            with open(analytics_file, 'r') as f:
                analytics = json.load(f)
            print(f"Analytics entries: {len(analytics)}")
        except Exception as e:
            print(f"⚠️  Error reading analytics file: {str(e)}")
    else:
        print("❌ Analytics file missing")
    
    print(f"\nData persistence checks passed: {checks_passed}/{total_checks}")
    return checks_passed == total_checks

def main():
    """Run all backend API tests"""
    print("🚀 Starting Screen Recorder Backend API Tests")
    print(f"Base URL: {BASE_URL}")
    print(f"API Base: {API_BASE}")
    
    # Track test results
    test_results = {
        'upload': False,
        'streaming': False,
        'metadata': False,
        'analytics_update': False,
        'analytics_get': False,
        'error_cases': False,
        'data_persistence': False
    }
    
    # Test 1: Video Upload
    video_id = test_video_upload()
    test_results['upload'] = video_id is not None
    
    if video_id:
        # Test 2: Video Streaming
        test_results['streaming'] = test_video_streaming(video_id)
        
        # Test 3: Video Metadata
        test_results['metadata'] = test_video_metadata(video_id)
        
        # Test 4: Analytics Update
        test_results['analytics_update'] = test_analytics_update(video_id)
        
        # Test 5: Analytics Retrieval
        test_results['analytics_get'] = test_analytics_get(video_id)
    
    # Test 6: Error Cases
    test_results['error_cases'] = test_error_cases()
    
    # Test 7: Data Persistence
    test_results['data_persistence'] = check_data_persistence()
    
    # Summary
    print("\n" + "="*50)
    print("🏁 TEST SUMMARY")
    print("="*50)
    
    passed_tests = sum(test_results.values())
    total_tests = len(test_results)
    
    for test_name, passed in test_results.items():
        status = "✅ PASS" if passed else "❌ FAIL"
        print(f"{test_name.replace('_', ' ').title()}: {status}")
    
    print(f"\nOverall: {passed_tests}/{total_tests} tests passed")
    
    if passed_tests == total_tests:
        print("🎉 All tests passed! Backend API is working correctly.")
    else:
        print("⚠️  Some tests failed. Check the details above.")
    
    return test_results

if __name__ == "__main__":
    main()