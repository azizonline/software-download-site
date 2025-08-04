#!/usr/bin/env python3
"""
Script to populate the database with software tags and assign them to existing software
"""

import sqlite3
import os

def create_tags_and_associations():
    # Database path
    db_path = 'software_hub.db'
    
    # Connect to database
    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()
    
    # Sample tags
    tags = [
        {'name': 'Development', 'description': 'Software development tools and IDEs'},
        {'name': 'Productivity', 'description': 'Office and productivity applications'},
        {'name': 'Media', 'description': 'Audio, video, and multimedia software'},
        {'name': 'Gaming', 'description': 'Games and gaming platforms'},
        {'name': 'Communication', 'description': 'Chat, video call, and communication tools'},
        {'name': 'Browser', 'description': 'Web browsers and internet tools'},
        {'name': 'Graphics', 'description': 'Image editing and graphic design software'},
        {'name': 'Utility', 'description': 'System utilities and tools'},
        {'name': 'Programming', 'description': 'Programming languages and tools'},
        {'name': 'Version Control', 'description': 'Source code management tools'},
        {'name': 'Free', 'description': 'Free and open source software'},
        {'name': 'Commercial', 'description': 'Commercial and paid software'},
        {'name': 'Cross-platform', 'description': 'Works on multiple operating systems'},
        {'name': 'Windows', 'description': 'Windows-specific software'},
        {'name': 'Popular', 'description': 'Widely used and popular software'}
    ]
    
    # Insert tags
    tag_ids = {}
    for tag in tags:
        cursor.execute('''
            INSERT OR IGNORE INTO software_tags (name, description)
            VALUES (?, ?)
        ''', (tag['name'], tag['description']))
        
        # Get the tag ID
        cursor.execute('SELECT id FROM software_tags WHERE name = ?', (tag['name'],))
        tag_id = cursor.fetchone()[0]
        tag_ids[tag['name']] = tag_id
    
    # Software tag associations
    software_tags = {
        'Visual Studio Code': ['Development', 'Programming', 'Free', 'Cross-platform', 'Popular'],
        'Google Chrome': ['Browser', 'Free', 'Cross-platform', 'Popular'],
        'Adobe Photoshop 2024': ['Graphics', 'Commercial', 'Popular'],
        'Microsoft Office 365': ['Productivity', 'Commercial', 'Popular'],
        'VLC Media Player': ['Media', 'Free', 'Cross-platform', 'Popular'],
        'Discord': ['Communication', 'Gaming', 'Free', 'Cross-platform', 'Popular'],
        'Steam': ['Gaming', 'Free', 'Popular'],
        'Spotify': ['Media', 'Free', 'Cross-platform', 'Popular'],
        'WinRAR': ['Utility', 'Commercial', 'Windows'],
        'Zoom': ['Communication', 'Commercial', 'Cross-platform', 'Popular'],
        'Python 3.12': ['Programming', 'Development', 'Free', 'Cross-platform'],
        'Git for Windows': ['Version Control', 'Development', 'Free', 'Windows']
    }
    
    # Get software IDs
    cursor.execute('SELECT id, name FROM software')
    software_list = cursor.fetchall()
    software_ids = {name: id for id, name in software_list}
    
    # Create tag associations
    for software_name, tag_names in software_tags.items():
        if software_name in software_ids:
            software_id = software_ids[software_name]
            for tag_name in tag_names:
                if tag_name in tag_ids:
                    tag_id = tag_ids[tag_name]
                    cursor.execute('''
                        INSERT OR IGNORE INTO software_tag_associations (software_id, tag_id)
                        VALUES (?, ?)
                    ''', (software_id, tag_id))
    
    # Commit changes
    conn.commit()
    
    # Get counts
    cursor.execute('SELECT COUNT(*) FROM software_tags')
    tag_count = cursor.fetchone()[0]
    
    cursor.execute('SELECT COUNT(*) FROM software_tag_associations')
    association_count = cursor.fetchone()[0]
    
    print(f"Successfully created {tag_count} tags and {association_count} tag associations.")
    
    # Close connection
    conn.close()

if __name__ == '__main__':
    create_tags_and_associations()

