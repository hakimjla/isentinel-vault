import urllib.request
import json


def get_ip_info(ip_address: str) -> dict:
    if not ip_address or ip_address in ('127.0.0.1', 'localhost', '::1'):
        return {'country': 'Local', 'city': 'Local', 'region': '', 'flag': '🖥️', 'lat': 0, 'lon': 0}
    
    # Handle docker internal IPs
    if ip_address.startswith('172.') or ip_address.startswith('192.168.') or ip_address.startswith('10.'):
        return {'country': 'Internal Network', 'city': 'Private', 'region': '', 'flag': '🔒', 'lat': 0, 'lon': 0}

    try:
        url = f'http://ip-api.com/json/{ip_address}?fields=status,country,countryCode,regionName,city,lat,lon,isp'
        req = urllib.request.Request(url, headers={'User-Agent': 'ISentinelVault/1.0'})
        with urllib.request.urlopen(req, timeout=3) as response:
            data = json.loads(response.read().decode())
        if data.get('status') == 'success':
            country_code = data.get('countryCode', '')
            flag = _country_flag(country_code)
            return {
                'country': data.get('country', 'Unknown'),
                'city': data.get('city', 'Unknown'),
                'region': data.get('regionName', ''),
                'isp': data.get('isp', ''),
                'flag': flag,
                'lat': data.get('lat', 0),
                'lon': data.get('lon', 0),
                'country_code': country_code
            }
    except Exception as e:
        print(f'[GEO] Failed for {ip_address}: {e}')
    
    return {'country': 'Unknown', 'city': 'Unknown', 'region': '', 'flag': '🌐', 'lat': 0, 'lon': 0}


def _country_flag(country_code: str) -> str:
    if not country_code or len(country_code) != 2:
        return '🌐'
    return ''.join(chr(0x1F1E6 + ord(c) - ord('A')) for c in country_code.upper())
