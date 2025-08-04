#!/usr/bin/env python3
"""
Script to populate the database with sample software data
"""

import sqlite3
import os
from werkzeug.security import generate_password_hash

def create_sample_data():
    # Database path
    db_path = 'software_hub.db'
    
    # Connect to database
    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()
    
    # Get admin user ID
    cursor.execute('SELECT id FROM user WHERE is_admin = 1 LIMIT 1')
    admin_result = cursor.fetchone()
    if not admin_result:
        print("Error: No admin user found. Please run the Flask app first to create the admin user.")
        return
    
    admin_user_id = admin_result[0]
    print(f"Using admin user ID: {admin_user_id}")
    
    # Sample software data
    sample_software = [
        {
            'name': 'Visual Studio Code',
            'description': 'A lightweight but powerful source code editor which runs on your desktop and is available for Windows, macOS and Linux.',
            'version': '1.85.2',
            'file_size': '95.2 MB',
            'download_url': 'https://drive.google.com/file/d/1example_vscode/view?usp=sharing',
            'status': 'active'
        },
        {
            'name': 'Google Chrome',
            'description': 'A fast, secure, and free web browser built for the modern web. Chrome syncs bookmarks across all your devices.',
            'version': '120.0.6099.129',
            'file_size': '1.2 GB',
            'download_url': 'https://drive.google.com/file/d/1example_chrome/view?usp=sharing',
            'status': 'active'
        },
        {
            'name': 'Adobe Photoshop 2024',
            'description': 'The world\'s best imaging and graphic design software. Create and enhance photographs, illustrations and 3D artwork.',
            'version': '25.3.1',
            'file_size': '4.8 GB',
            'download_url': 'https://drive.google.com/file/d/1example_photoshop/view?usp=sharing',
            'status': 'active'
        },
        {
            'name': 'Microsoft Office 365',
            'description': 'Get the latest Office apps, cloud file storage, advanced security, and more—all in one convenient subscription.',
            'version': '2024',
            'file_size': '3.2 GB',
            'download_url': 'https://drive.google.com/file/d/1example_office/view?usp=sharing',
            'status': 'active'
        },
        {
            'name': 'VLC Media Player',
            'description': 'A free and open source cross-platform multimedia player and framework that plays most multimedia files.',
            'version': '3.0.20',
            'file_size': '42.1 MB',
            'download_url': 'https://drive.google.com/file/d/1example_vlc/view?usp=sharing',
            'status': 'active'
        },
        {
            'name': 'Discord',
            'description': 'All-in-one voice and text chat for gamers that\'s free, secure, and works on both your desktop and phone.',
            'version': '1.0.9024',
            'file_size': '89.7 MB',
            'download_url': 'https://drive.google.com/file/d/1example_discord/view?usp=sharing',
            'status': 'active'
        },
        {
            'name': 'Steam',
            'description': 'The ultimate destination for playing, discussing, and creating games. Access thousands of games from indie to AAA.',
            'version': '3.5.7.8',
            'file_size': '2.1 MB',
            'download_url': 'https://drive.google.com/file/d/1example_steam/view?usp=sharing',
            'status': 'active'
        },
        {
            'name': 'Spotify',
            'description': 'Music for everyone. Millions of songs and podcasts. No credit card needed.',
            'version': '1.2.25.1011',
            'file_size': '153 MB',
            'download_url': 'https://drive.google.com/file/d/1example_spotify/view?usp=sharing',
            'status': 'active'
        },
        {
            'name': 'WinRAR',
            'description': 'A powerful archiver extractor tool for Windows. Supports RAR, ZIP, CAB, ARJ, LZH, TAR, GZip, UUE, ISO, BZIP2, Z and 7-Zip.',
            'version': '6.24',
            'file_size': '3.2 MB',
            'download_url': 'https://drive.google.com/file/d/1example_winrar/view?usp=sharing',
            'status': 'active'
        },
        {
            'name': 'Zoom',
            'description': 'Video conferencing, web conferencing, webinars, screen sharing. Zoom unifies cloud video conferencing.',
            'version': '5.17.0',
            'file_size': '67.8 MB',
            'download_url': 'https://drive.google.com/file/d/1example_zoom/view?usp=sharing',
            'status': 'active'
        },
        {
            'name': 'Python 3.12',
            'description': 'Python is a programming language that lets you work quickly and integrate systems more effectively.',
            'version': '3.12.1',
            'file_size': '25.4 MB',
            'download_url': 'https://drive.google.com/file/d/1example_python/view?usp=sharing',
            'status': 'active'
        },
        {
            'name': 'Git for Windows',
            'description': 'Git is a free and open source distributed version control system designed to handle everything from small to very large projects.',
            'version': '2.43.0',
            'file_size': '48.9 MB',
            'download_url': 'https://drive.google.com/file/d/1example_git/view?usp=sharing',
            'status': 'active'
        }
    ]
    
    # Insert sample software
    for software in sample_software:
        cursor.execute('''
            INSERT INTO software (name, description, version, file_size, download_url, status, download_count, admin_user_id)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        ''', (
            software['name'],
            software['description'],
            software['version'],
            software['file_size'],
            software['download_url'],
            software['status'],
            0,  # Initial download count
            admin_user_id  # Admin user ID
        ))
    
    # Commit changes
    conn.commit()
    
    # Get count of inserted software
    cursor.execute('SELECT COUNT(*) FROM software')
    count = cursor.fetchone()[0]
    
    print(f"Successfully added {len(sample_software)} software entries to the database.")
    print(f"Total software in database: {count}")
    
    # Close connection
    conn.close()

if __name__ == '__main__':
    create_sample_data()

