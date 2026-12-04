using UnityEngine;

public class CameraFollow : MonoBehaviour
{
    public Transform target;
    public Vector3 offset = new Vector3(0, 8, 10);

    void LateUpdate()
    {
        if (target == null) return;
        transform.position = Vector3.Lerp(transform.position, target.position + offset, 1f - Mathf.Exp(-7f * Time.deltaTime));
        transform.LookAt(target.position);
    }
}
