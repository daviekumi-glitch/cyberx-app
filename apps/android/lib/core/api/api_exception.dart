/// Stable error surface for every backend call made by the app.
class ApiException implements Exception {
  const ApiException(this.code, this.message, {this.statusCode, this.details});

  final String code;
  final String message;
  final int? statusCode;
  final Object? details;

  bool get isUnauthorized => code == 'unauthorized' || statusCode == 401;
  bool get isForbidden => code == 'forbidden' || statusCode == 403;

  @override
  String toString() => 'ApiException($code): $message';
}
